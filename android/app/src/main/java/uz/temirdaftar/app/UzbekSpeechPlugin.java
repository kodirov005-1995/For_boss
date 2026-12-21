package uz.temirdaftar.app;

import android.Manifest;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.ArrayList;

@CapacitorPlugin(
    name = "UzbekSpeech",
    permissions = {
        @Permission(
            alias = "microphone",
            strings = { Manifest.permission.RECORD_AUDIO }
        )
    }
)
public class UzbekSpeechPlugin extends Plugin {

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer speechRecognizer;
    private boolean isListening = false;
    private String currentLanguage = "uz-UZ";
    private String accumulatedText = "";
    private String latestPartial = "";
    private int consecutiveErrors = 0;
    private long lastRmsNotifyMs = 0L;
    private PluginCall pendingStopCall = null;
    private Runnable restartRunnable = null;
    private Runnable stopTimeoutRunnable = null;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        boolean available = SpeechRecognizer.isRecognitionAvailable(getContext());
        JSObject ret = new JSObject();
        ret.put("available", available);
        call.resolve(ret);
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (!SpeechRecognizer.isRecognitionAvailable(getContext())) {
            call.reject("SPEECH_UNAVAILABLE");
            return;
        }

        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "micPermissionCallback");
            return;
        }

        beginListening(call);
    }

    @PermissionCallback
    private void micPermissionCallback(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            beginListening(call);
        } else {
            call.reject("PERMISSION_DENIED");
        }
    }

    private void beginListening(PluginCall call) {
        final String language = call.getString("language", "uz-UZ");
        currentLanguage = (language == null || language.trim().isEmpty()) ? "uz-UZ" : language.trim();

        mainHandler.post(() -> {
            cancelScheduledRunnables();
            destroyRecognizerLocked();
            pendingStopCall = null;
            accumulatedText = "";
            latestPartial = "";
            consecutiveErrors = 0;
            isListening = true;

            try {
                createAndStartRecognizerLocked();
                call.resolve();
            } catch (Exception ex) {
                isListening = false;
                destroyRecognizerLocked();
                call.reject("START_FAILED: " + ex.getMessage());
            }
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        mainHandler.post(() -> {
            isListening = false;
            cancelRestartRunnable();

            if (speechRecognizer == null) {
                JSObject ret = new JSObject();
                ret.put("transcript", combineTranscript(accumulatedText, latestPartial));
                call.resolve(ret);
                return;
            }

            pendingStopCall = call;
            try {
                speechRecognizer.stopListening();
            } catch (Exception ignored) {
                resolvePendingStopLocked();
                return;
            }

            cancelStopTimeoutRunnable();
            stopTimeoutRunnable = this::resolvePendingStopLocked;
            mainHandler.postDelayed(stopTimeoutRunnable, 750L);
        });
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        mainHandler.post(() -> {
            isListening = false;
            pendingStopCall = null;
            accumulatedText = "";
            latestPartial = "";
            cancelScheduledRunnables();
            destroyRecognizerLocked();
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        mainHandler.post(() -> {
            isListening = false;
            pendingStopCall = null;
            cancelScheduledRunnables();
            destroyRecognizerLocked();
        });
    }

    private void createAndStartRecognizerLocked() {
        destroyRecognizerLocked();
        speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
        speechRecognizer.setRecognitionListener(new RecognitionListener() {
            @Override
            public void onReadyForSpeech(Bundle params) {
                consecutiveErrors = 0;
            }

            @Override
            public void onBeginningOfSpeech() {
                consecutiveErrors = 0;
            }

            @Override
            public void onRmsChanged(float rmsdB) {
                long now = System.currentTimeMillis();
                if (now - lastRmsNotifyMs < 60L) {
                    return;
                }
                lastRmsNotifyMs = now;
                JSObject data = new JSObject();
                data.put("rms", rmsdB);
                notifyListeners("rmsChanged", data);
            }

            @Override
            public void onBufferReceived(byte[] buffer) {
                // Not used
            }

            @Override
            public void onEndOfSpeech() {
                // Handled in onResults or onError
            }

            @Override
            public void onError(int error) {
                if (pendingStopCall != null) {
                    resolvePendingStopLocked();
                    return;
                }

                if (!isListening) {
                    return;
                }

                boolean recoverable =
                    error == SpeechRecognizer.ERROR_NO_MATCH ||
                    error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ||
                    error == SpeechRecognizer.ERROR_CLIENT ||
                    error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY;

                if (recoverable && consecutiveErrors < 12) {
                    consecutiveErrors += 1;
                    // Keep any partial text we heard before a silence cutoff
                    if (!latestPartial.isEmpty()) {
                        accumulatedText = combineTranscript(accumulatedText, latestPartial);
                        latestPartial = "";
                    }
                    scheduleRestartLocked(error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ? 400L : 200L);
                    return;
                }

                isListening = false;
                destroyRecognizerLocked();
                JSObject errObj = new JSObject();
                errObj.put("code", error);
                errObj.put("message", describeError(error));
                notifyListeners("speechError", errObj);
            }

            @Override
            public void onResults(Bundle results) {
                consecutiveErrors = 0;
                String recognized = extractTopResult(results);
                if (!recognized.isEmpty()) {
                    accumulatedText = combineTranscript(accumulatedText, recognized);
                    latestPartial = "";
                    JSObject data = new JSObject();
                    data.put("text", accumulatedText);
                    notifyListeners("finalResult", data);
                }

                if (pendingStopCall != null) {
                    resolvePendingStopLocked();
                    return;
                }

                if (isListening) {
                    scheduleRestartLocked(150L);
                }
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                String partial = extractTopResult(partialResults);
                if (!partial.isEmpty()) {
                    latestPartial = partial;
                    JSObject data = new JSObject();
                    data.put("text", combineTranscript(accumulatedText, latestPartial));
                    notifyListeners("partialResult", data);
                }
            }

            @Override
            public void onEvent(int eventType, Bundle params) {
                // Not used
            }
        });

        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, currentLanguage);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, currentLanguage);
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 4000L);
        intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 3000L);

        speechRecognizer.startListening(intent);
    }

    private void scheduleRestartLocked(long delayMs) {
        cancelRestartRunnable();
        restartRunnable = () -> {
            if (!isListening) return;
            try {
                createAndStartRecognizerLocked();
            } catch (Exception ex) {
                isListening = false;
                destroyRecognizerLocked();
                JSObject errObj = new JSObject();
                errObj.put("code", -1);
                errObj.put("message", ex.getMessage() != null ? ex.getMessage() : "Restart failed");
                notifyListeners("speechError", errObj);
            }
        };
        mainHandler.postDelayed(restartRunnable, delayMs);
    }

    private void resolvePendingStopLocked() {
        cancelStopTimeoutRunnable();
        PluginCall call = pendingStopCall;
        pendingStopCall = null;
        String finalTranscript = combineTranscript(accumulatedText, latestPartial);
        destroyRecognizerLocked();
        if (call != null) {
            JSObject ret = new JSObject();
            ret.put("transcript", finalTranscript);
            call.resolve(ret);
        }
    }

    private void destroyRecognizerLocked() {
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
            } catch (Exception ignored) {}
            try {
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }
    }

    private void cancelRestartRunnable() {
        if (restartRunnable != null) {
            mainHandler.removeCallbacks(restartRunnable);
            restartRunnable = null;
        }
    }

    private void cancelStopTimeoutRunnable() {
        if (stopTimeoutRunnable != null) {
            mainHandler.removeCallbacks(stopTimeoutRunnable);
            stopTimeoutRunnable = null;
        }
    }

    private void cancelScheduledRunnables() {
        cancelRestartRunnable();
        cancelStopTimeoutRunnable();
    }

    private static String extractTopResult(Bundle bundle) {
        if (bundle == null) return "";
        ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (matches == null || matches.isEmpty()) return "";
        String first = matches.get(0);
        return first != null ? first.trim() : "";
    }

    private static String combineTranscript(String base, String addition) {
        String a = base != null ? base.trim() : "";
        String b = addition != null ? addition.trim() : "";
        if (a.isEmpty()) return b;
        if (b.isEmpty()) return a;
        return a + " " + b;
    }

    private static String describeError(int error) {
        switch (error) {
            case SpeechRecognizer.ERROR_AUDIO:
                return "Audio recording error";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                return "Microphone permission denied";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                return "Network required for speech recognition";
            case SpeechRecognizer.ERROR_SERVER:
                return "Speech service error";
            default:
                return "Speech recognition error (" + error + ")";
        }
    }
}
