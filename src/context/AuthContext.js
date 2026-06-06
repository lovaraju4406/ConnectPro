"use client";
// PATH: src/context/AuthContext.js — REPLACE entire file

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);

        // Auto-create user in MongoDB if they don't exist yet.
        // This is the fix for "User not found" — previously the user
        // was only saved during the profile/complete flow, so anyone
        // who logged in via Google without completing profile got 404.
        try {
          await fetch("/api/users", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              firebaseUid:    firebaseUser.uid,
              email:          firebaseUser.email || "",
              name:           firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Developer",
              profilePicture: firebaseUser.photoURL || "",
            }),
          });
        } catch {
          // Silently ignore — 409 conflict means user already exists, which is fine
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};