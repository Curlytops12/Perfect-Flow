import { useState, useEffect } from 'react';
import { supabase, supabaseReady } from '../utils/supabaseClient';
import { POS_ADMIN_EMAIL } from '../utils/constants';

export function useAuth() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [hasPosAccess, setHasPosAccess] = useState(false);

  useEffect(() => {
    if (!supabaseReady) {
      setAuthLoading(false);
      setProfileLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
      setAuthLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    let cancelled = false;
    setProfileLoading(true);
    supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) {
          setProfile(data || null);
          setProfileLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session) { setHasPosAccess(false); return; }
    let cancelled = false;
    supabase.rpc('is_pos_user').then(({ data }) => {
      if (!cancelled) setHasPosAccess(!!data);
    });
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  const isPosAdmin = session?.user?.email === POS_ADMIN_EMAIL;

  const signInWithEmail = async (email) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    return { error };
  };

  const signUpWithPassword = async (email, password) => {
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: window.location.origin },
    });
    return { error };
  };

  const signInWithPassword = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    return { error };
  };

  const resetPasswordForEmail = async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    });
    return { error };
  };

  const updatePassword = async (newPassword) => {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (!error) setRecoveryMode(false);
    return { error };
  };

  const updateProfile = async (updates) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', session.user.id)
      .select()
      .single();
    if (!error) setProfile(data);
    return { data, error };
  };

  const signOut = () => supabase.auth.signOut();

  const createProfile = async (username, displayName) => {
    const { data, error } = await supabase
      .from('profiles')
      .insert({ id: session.user.id, username: username.toLowerCase().trim(), display_name: displayName || username })
      .select()
      .single();
    if (!error) setProfile(data);
    return { data, error };
  };

  return {
    session,
    profile,
    loading: authLoading || profileLoading,
    recoveryMode,
    hasPosAccess,
    isPosAdmin,
    signInWithEmail,
    signUpWithPassword,
    signInWithPassword,
    signInWithGoogle,
    resetPasswordForEmail,
    updatePassword,
    updateProfile,
    signOut,
    createProfile,
  };
}
