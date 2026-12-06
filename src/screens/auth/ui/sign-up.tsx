import Input from "@/components/input/CInput";
import { useAlertStore } from "@/store/alert.store";
import { useTheme } from "@/themes/theme.context";

import { useRouter } from "expo-router";
import { ArrowRight, Eye, EyeOff } from "lucide-react-native";
import { useCallback, useState } from "react";
import { useForm } from "react-hook-form";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";

import { useRegisterUserMutation } from "../api/api.queries";
import { AuthShell, useAuthFormStyles, withOpacity } from "./AuthShell";

interface SignUpFormValues {
  email: string;
  name: string;
  password: string;
}

/**
 * Validates and normalizes sign-up form values into a registration payload.
 * Returns null when any required field is missing or blank.
 */
export const buildRegisterPayload = (data: Partial<SignUpFormValues>) => {
  const { password, name, email } = data;

  if (
    typeof password !== "string" ||
    !password.trim() ||
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.trim()
  ) {
    return null;
  }

  return {
    password: password.trim(),
    name: name.trim(),
    email: email.trim(),
  };
};

const SignUp = () => {
  const { Theme } = useTheme();
  const router = useRouter();
  const styles = useAuthFormStyles();
  const [showPassword, setShowPassword] = useState(false);
  const { control, handleSubmit } = useForm<SignUpFormValues>({
    defaultValues: { email: "", name: "", password: "" },
  });
  const { mutate, isPending } = useRegisterUserMutation();
  const success = useAlertStore((state) => state.success);

  const handleRegister = useCallback(
    (data: Partial<SignUpFormValues>) => {
      const payload = buildRegisterPayload(data);

      if (!payload) {
        Alert.alert("Error", "Complete all registration fields");
        return;
      }

      mutate(payload, {
        onSuccess: ({ data: response }) => {
          if (response.success) {
            const bodyData = response?.data;
            router.push({
              pathname: "/(auth)/verfiy-otp",
              params: {
                userId: bodyData?.userId,
                email: payload.email,
                password: payload.password,
              },
            });
            success("Registration Successfull", bodyData.message);
          }
        },
      });
    },
    [mutate, router, success],
  );

  const onSubmit = useCallback(
    (data: SignUpFormValues) => {
      handleRegister(data);
    },
    [handleRegister],
  );

  const inputStyleConfig = {
    container: styles.inputContainer,
    input: styles.inputBox,
    textInput: styles.inputText,
  };

  return (
    <AuthShell
      title="Create account"
      subtitle="Create your account and start listening to your favorite music."
      showcaseTitle="Join the rhythm"
      showcaseSubtitle="Build playlists, save favorites, and take your music library with you on every device."
    >
      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <Input
            name="email"
            control={control}
            placeholder="you@example.com"
            rules={{ required: "Email is required" }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            returnKeyType="next"
            styles={inputStyleConfig}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <Input
            name="name"
            control={control}
            placeholder="Your name"
            rules={{ required: "Name is required" }}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            styles={inputStyleConfig}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <Input
            name="password"
            control={control}
            placeholder="Create a password"
            rules={{ required: "Password is required" }}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry={!showPassword}
            returnKeyType="done"
            onSubmitEditing={() => {
              void handleSubmit(onSubmit)();
            }}
            styles={inputStyleConfig}
            rightItem={
              <Pressable
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? "Hide password" : "Show password"
                }
                style={styles.eyeButton}
              >
                {showPassword ? (
                  <EyeOff
                    size={18}
                    color={withOpacity(Theme.colors.text, 0.65)}
                  />
                ) : (
                  <Eye size={18} color={withOpacity(Theme.colors.text, 0.65)} />
                )}
              </Pressable>
            }
          />
        </View>

        <Pressable
          disabled={isPending}
          onPress={() => {
            void handleSubmit(onSubmit)();
          }}
          style={({ pressed }) => [
            styles.submitButton,
            isPending && styles.submitButtonDisabled,
            pressed && !isPending && styles.buttonPressed,
          ]}
        >
          {isPending ? (
            <ActivityIndicator size="small" color={Theme.colors.background} />
          ) : (
            <View style={styles.submitButtonContent}>
              <Text style={styles.submitButtonText}>Create Account</Text>
              <ArrowRight size={18} color={Theme.colors.background} />
            </View>
          )}
        </Pressable>
      </View>

      <View style={styles.dividerContainer}>
        <View style={styles.divider} />
        <Text style={styles.orText}>or</Text>
        <View style={styles.divider} />
      </View>

      <View style={styles.footerContainer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Pressable
          onPress={() => router.push("/(auth)/sign-in" as any)}
          hitSlop={8}
        >
          <Text style={styles.footerLink}>Log in</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
};

export default SignUp;
