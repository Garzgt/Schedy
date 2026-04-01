import { supabase } from '@/lib/supabaseClient';

export const profileService = {
  async getProfile() {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error('Not authenticated');
      }

      const { data: profile, error } = await supabase
        .from('admin_profile')
        .select('id, full_name, email, avatar_url, updated_at')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      return { data: profile, error: null };
    } catch (error) {
      console.error('[profileService.getProfile] Error:', error);
      return { data: null, error: error.message };
    }
  },

  async updateProfile(profileData) {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error('Not authenticated');
      }

      const { data: updatedProfile, error } = await supabase
        .from('admin_profile')
        .update({
          full_name: profileData.full_name.trim(),
          email: profileData.email.trim(),
          avatar_url: profileData.avatar_url || null
        })
        .eq('id', user.id)
        .select('id, full_name, email, avatar_url, updated_at')
        .single();

      if (error) throw error;

      return { data: updatedProfile, error: null };
    } catch (error) {
      console.error('[profileService.updateProfile] Error:', error);
      return { data: null, error: error.message };
    }
  },

  async changePassword(currentPassword, newPassword) {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error('Not authenticated');

      // Verify current password
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword
      });

      if (signInError) {
        throw new Error('Current password is incorrect');
      }

      // Update to new password
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (updateError) throw updateError;

      return { data: { message: 'Password changed successfully' }, error: null };
    } catch (error) {
      console.error('[profileService.changePassword] Error:', error);
      return { data: null, error: error.message };
    }
  }
};