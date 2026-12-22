package io.github.woodlandwhitt.nasusquehanna;

import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

/** Journal lock, spoken meditations, and keeping the screen on during a session. */
@CapacitorPlugin(name = "PhoneExtras")
public class PhoneExtrasPlugin extends Plugin {

    private static final int LOCK = BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL;

    private TextToSpeech voice;
    private boolean voiceReady;

    @PluginMethod
    public void canLock(PluginCall call) {
        call.resolve(ok(BiometricManager.from(getContext()).canAuthenticate(LOCK) == BiometricManager.BIOMETRIC_SUCCESS));
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            BiometricPrompt prompt = new BiometricPrompt(
                getActivity(),
                ContextCompat.getMainExecutor(getContext()),
                new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        call.resolve(ok(true));
                    }

                    @Override
                    public void onAuthenticationError(int code, @NonNull CharSequence message) {
                        call.resolve(ok(false));
                    }
                }
            );
            prompt.authenticate(
                new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(call.getString("title", "Unlock"))
                    .setAllowedAuthenticators(LOCK)
                    .build()
            );
        });
    }

    @PluginMethod
    public void hideFromRecents(PluginCall call) {
        flag(call, WindowManager.LayoutParams.FLAG_SECURE);
    }

    @PluginMethod
    public void keepAwake(PluginCall call) {
        flag(call, WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void flag(PluginCall call, int flag) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(flag);
            else getActivity().getWindow().clearFlags(flag);
            call.resolve();
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (voiceReady) {
                call.resolve(ok(say(call)));
                return;
            }
            if (voice != null) voice.shutdown();
            voice = new TextToSpeech(getContext(), (status) -> {
                if (status == TextToSpeech.SUCCESS && voice.setLanguage(Locale.US) >= TextToSpeech.LANG_AVAILABLE) {
                    voice.setSpeechRate(0.82f);
                    voice.setPitch(0.95f);
                    voiceReady = true;
                }
                call.resolve(ok(voiceReady && say(call)));
            });
        });
    }

    private boolean say(PluginCall call) {
        return voice.speak(call.getString("text", ""), TextToSpeech.QUEUE_FLUSH, null, "step") == TextToSpeech.SUCCESS;
    }

    @PluginMethod
    public void hush(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (voice != null) voice.stop();
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (voice != null) voice.shutdown();
    }

    private static JSObject ok(boolean value) {
        return new JSObject().put("ok", value);
    }
}
