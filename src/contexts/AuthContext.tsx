import React, { createContext, useContext, useEffect, useState } from "react";
import { User, SignInRequest, SignInResponse } from "@/types";
import { supabase } from "@/lib/supabase";
import { API_BASE_URL } from "@/lib/supabase";

interface AuthContextType {
  user: User | null;
  profile: User | null;
  loading: boolean;
  signIn: (credentials: SignInRequest) => Promise<SignInResponse>;
  signOut: () => Promise<void>;
  getToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    const getSession = async () => {
      try {
        console.log("Getting initial session...");
        const {
          data: { session },
        } = await supabase.auth.getSession();

        console.log("Session status:", session ? "Active" : "No session");

        if (session?.user) {
          console.log("User authenticated in Supabase, fetching profile...");
          // Fetch user profile from our API
          const url = `${API_BASE_URL.replace("/api", "")}/api/auth/me`;
          console.log("Fetching user profile from:", url);
          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          });

          if (response.ok) {
            const userData = await response.json();
            console.log("User profile fetched successfully");
            setUser(userData);
          } else {
            console.error(
              "Failed to fetch user profile:",
              await response.text()
            );
            // If we can't get the user profile, sign out from Supabase to clear the session
            await supabase.auth.signOut();
            setUser(null);
          }
        }
      } catch (error) {
        console.error("Error getting session:", error);
      } finally {
        setLoading(false);
      }
    };

    getSession();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log(
        "Auth state changed:",
        event,
        session?.user ? "User present" : "No user"
      );

      if (event === "SIGNED_IN" && session?.user) {
        // Fetch user profile from our API
        try {
          const url = `${API_BASE_URL.replace("/api", "")}/api/auth/me`;
          console.log("Auth state changed - fetching profile from:", url);

          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          });

          if (response.ok) {
            const userData = await response.json();
            console.log("User profile fetched after auth state change");
            setUser(userData);
          } else {
            console.error(
              "Failed to fetch user profile after auth state change:",
              await response.text()
            );
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }
      } else if (event === "SIGNED_OUT") {
        console.log("User signed out, clearing user state");
        setUser(null);
      }

      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (
    credentials: SignInRequest
  ): Promise<SignInResponse> => {
    try {
      const url = `${API_BASE_URL}/auth/signin`;
      console.log("Signing in to:", url);

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(credentials),
      });

      // Handle non-OK responses
      if (!response.ok) {
        // Try to parse error response as JSON
        try {
          const errorData = await response.json();
          throw new Error(
            errorData.error || `Sign in failed with status ${response.status}`
          );
        } catch (parseError) {
          // If JSON parsing fails, use status text
          throw new Error(
            `Authentication failed: ${response.statusText || response.status}`
          );
        }
      }

      // Try to parse the response body
      try {
        const data: SignInResponse = await response.json();
        console.log("Sign in response:", data);

        if (!data || !data.user) {
          throw new Error("Invalid response format");
        }

        // If we have a session from the backend, set it up in Supabase
        if (data.session && data.session.access_token) {
          console.log("Setting up Supabase session with token");
          const { error } = await supabase.auth.setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
          });

          if (error) {
            console.error("Error setting Supabase session:", error);
          } else {
            console.log("Supabase session set successfully");
          }
        } else {
          console.warn("No session data received from backend");
        }

        setUser(data.user);
        return data;
      } catch (parseError) {
        console.error("Error parsing response:", parseError);
        throw new Error("Failed to process server response");
      }
    } catch (error) {
      console.error("Sign in error:", error);
      throw error;
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      setUser(null);
    } catch (error) {
      console.error("Sign out error:", error);
      throw error;
    }
  };

  const getToken = async (): Promise<string | null> => {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || null;
  };

  const value: AuthContextType = {
    user,
    profile: user, // For compatibility with existing components
    loading,
    signIn,
    signOut,
    getToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
