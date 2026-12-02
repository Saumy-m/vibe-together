"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/app/components/navigation";
import { createClient } from "@/lib/supabase/client";



export default function ChatsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Define an inner async function inside the useEffect
    const supabase = createClient();
    async function checkAuthAndFetch() {
      const { data: { session } } = await supabase.auth.getSession();
      console.log("hiii debug statement 1");
      if (!session) {
        router.push("/login");
        return;
      }
      console.log("User is authenticated:", session.user.email);
      setLoading(false);
      //const userEmail = session.user.email ?? "";

      //fetchMatches(userEmail);
    }

    // Execute the inner async function immediately
    checkAuthAndFetch();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading...
      </div>
    );
  }

  return (
    <>
      <Navbar />

      <main className="login-input-frame py-10">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold text-white mb-8 text-center">
            Chats
          </h1>

          <div className="bg-slate-800 rounded-lg p-12 border border-slate-700 text-center">
            <p className="text-slate-300 text-lg">
              Connect and chat with your matches
            </p>
            <p className="text-slate-400 mt-4">Chat feature coming soon...</p>
          </div>
        </div>
      </main>
    </>
  );
}
