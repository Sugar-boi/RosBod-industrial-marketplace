"use client";

import { useEffect, useState } from "react";
import {
  GoogleLogin,
  GoogleOAuthProvider,
} from "@react-oauth/google";

type GoogleSignInButtonProps = {
  onCredential: (credential: string) => void;
  onError: (message: string) => void;
};

export default function GoogleSignInButton({
  onCredential,
  onError,
}: GoogleSignInButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const [buttonWidth, setButtonWidth] = useState(320);

  useEffect(() => {
    const updateButtonWidth = () => {
      setButtonWidth(Math.min(350, Math.max(200, window.innerWidth - 80)));
    };

    updateButtonWidth();
    window.addEventListener("resize", updateButtonWidth);

    return () => window.removeEventListener("resize", updateButtonWidth);
  }, []);

  if (!clientId) {
    return (
      <p className="text-sm text-red-600" role="alert">
        Google sign-in is not configured.
      </p>
    );
  }

  return (
    <GoogleOAuthProvider
      clientId={clientId}
      onScriptLoadError={() =>
        onError("Could not load Google sign-in. Please try again.")
      }
    >
      <GoogleLogin
        onSuccess={({ credential }) => {
          if (!credential) {
            onError("Google did not return a sign-in credential.");
            return;
          }

          onCredential(credential);
        }}
        onError={() => onError("Google sign-in failed. Please try again.")}
        useOneTap={false}
        theme="outline"
        size="large"
        text="continue_with"
        shape="rectangular"
        width={buttonWidth}
      />
    </GoogleOAuthProvider>
  );
}
