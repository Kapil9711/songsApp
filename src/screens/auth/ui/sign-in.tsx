import Input from "@/components/input/CInput";
import { useTheme } from "@/themes/theme.context";

import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowRight, Eye, EyeOff } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";

import { LoginPayload } from "../api/api";
import { useLoginUserMutation } from "../api/api.queries";
import { AuthShell, useAuthFormStyles, withOpacity } from "./AuthShell";

export { withOpacity };

interface SignInFormValues {
  userId: string;
  password: string;
}

/**
 * Validates form values and builds a LoginPayload using email or username.
 * Returns null when required credentials are missing or blank.
 */
export const buildLoginPayload = (
  data: Partial<SignInFormValues>,
): LoginPayload | null => {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const { password, userId } = data;

  if (
    typeof password !== "string" ||
    !password.trim() ||
    typeof userId !== "string" ||
    !userId.trim()
  ) {
    return null;
  }

  const identifier = userId.trim();
  const payload: LoginPayload = { password };

  if (emailRegex.test(identifier)) {
    payload.email = identifier;
  } else {
    payload.name = identifier;
  }

  return payload;
};

const SignIn = () => {
  const { Theme } = useTheme();
  const styles = useAuthFormStyles();
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; password?: string }>();
  const [showPassword, setShowPassword] = useState(false);
  const { control, handleSubmit, setValue } = useForm<SignInFormValues>({
    defaultValues: { userId: "", password: "" },
  });
  const { mutate, isPending } = useLoginUserMutation();

  const handleLogin = useCallback(
    (data: Partial<SignInFormValues>) => {
      const payload = buildLoginPayload(data);
      if (!payload) {
        Alert.alert("Error", "Enter your login details");
        return;
      }
      mutate(payload);
    },
    [mutate],
  );

  const onSubmit = useCallback(
    (data: SignInFormValues) => {
      handleLogin(data);
    },
    [handleLogin],
  );

  useEffect(() => {
    if (params.email && params.password) {
      setValue("userId", params.email);
      setValue("password", params.password);
      onSubmit({ userId: params.email, password: params.password });
    }
  }, [params.email, params.password, setValue, onSubmit]);

  const inputStyleConfig = {
    container: styles.inputContainer,
    input: styles.inputBox,
    textInput: styles.inputText,
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue listening to your favorite music."
    >
      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={styles.label}>Email or username</Text>
          <Input
            name="userId"
            control={control}
            placeholder="you@example.com or username"
            rules={{ required: "Email or username is required" }}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            returnKeyType="next"
            styles={inputStyleConfig}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <Input
            name="password"
            control={control}
            placeholder="Enter your password"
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
              <Text style={styles.submitButtonText}>Sign in</Text>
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
        <Text style={styles.footerText}>Don't have an account? </Text>
        <Pressable
          onPress={() => router.push("/(auth)/sign-up" as any)}
          hitSlop={8}
        >
          <Text style={styles.footerLink}>Sign up</Text>
        </Pressable>
      </View>
    </AuthShell>
  );
};

export default SignIn;
