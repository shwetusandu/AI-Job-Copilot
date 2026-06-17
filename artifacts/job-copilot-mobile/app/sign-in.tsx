import { useOAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

WebBrowser.maybeCompleteAuthSession();

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { startOAuthFlow } = useOAuth({ strategy: "oauth_google" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await startOAuthFlow();
      if (result.createdSessionId && result.setActive) {
        await result.setActive({ session: result.createdSessionId });
      }
    } catch (err) {
      setError("Sign in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: topPad }]}>
      <View style={styles.hero}>
        <View style={[styles.iconWrap, { backgroundColor: colors.primary, borderRadius: colors.radius * 2.5 }]}>
          <Ionicons name="briefcase" size={42} color={colors.primaryForeground} />
        </View>
        <Text style={[styles.appName, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Job Copilot
        </Text>
        <Text style={[styles.tagline, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          AI-powered job application assistant
        </Text>

        <View style={[styles.featuresCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
          {[
            { icon: "sparkles-outline" as const, label: "AI match scoring & resume tailoring" },
            { icon: "document-text-outline" as const, label: "Smart cover letter generation" },
            { icon: "mic-outline" as const, label: "Interview prep with STAR answers" },
          ].map((f) => (
            <View key={f.label} style={styles.featureRow}>
              <Ionicons name={f.icon} size={18} color={colors.primary} />
              <Text style={[styles.featureText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>{f.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={[styles.footer, { paddingBottom: bottomPad + 24 }]}>
        {error && (
          <Text style={[styles.errorText, { color: colors.destructive, fontFamily: "Inter_400Regular" }]}>{error}</Text>
        )}
        <TouchableOpacity
          onPress={handleGoogleSignIn}
          disabled={loading}
          activeOpacity={0.8}
          style={[
            styles.googleBtn,
            { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, opacity: loading ? 0.7 : 1 },
          ]}
        >
          {loading ? (
            <ActivityIndicator color={colors.foreground} />
          ) : (
            <>
              <Ionicons name="logo-google" size={20} color="#4285F4" />
              <Text style={[styles.googleBtnText, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                Continue with Google
              </Text>
            </>
          )}
        </TouchableOpacity>
        <Text style={[styles.legalText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          By continuing, you agree to our Terms of Service
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hero: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 12 },
  iconWrap: { width: 88, height: 88, justifyContent: "center", alignItems: "center", marginBottom: 8 },
  appName: { fontSize: 32, letterSpacing: -0.5 },
  tagline: { fontSize: 16, textAlign: "center", lineHeight: 24, marginBottom: 4 },
  featuresCard: {
    width: "100%",
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginTop: 8,
  },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureText: { fontSize: 14, lineHeight: 20, flex: 1 },
  footer: { paddingHorizontal: 24, gap: 12 },
  errorText: { fontSize: 13, textAlign: "center" },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 20,
  },
  googleBtnText: { fontSize: 16 },
  legalText: { fontSize: 12, textAlign: "center", lineHeight: 18 },
});
