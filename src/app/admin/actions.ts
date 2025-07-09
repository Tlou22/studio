
'use server';

import admin from '@/lib/firebase-admin';
import { getAuth } from 'firebase-admin/auth';
import { revalidatePath } from 'next/cache';

export async function claimAdminRole(uid: string): Promise<{ success: boolean; message: string }> {
  const auth = getAuth(admin.app());

  try {
    const listUsersResult = await auth.listUsers(1000);
    const existingAdmin = listUsersResult.users.find(
      (user) => !!user.customClaims?.admin
    );

    if (existingAdmin) {
      if (existingAdmin.uid !== uid) {
        return { success: false, message: 'An admin user already exists.' };
      } else {
        return { success: true, message: 'You are already an admin.' };
      }
    }

    await auth.setCustomUserClaims(uid, { admin: true });
    
    // Revalidate the admin path to reflect the change
    revalidatePath('/admin');

    return {
      success: true,
      message: 'Success! You are now an admin. Please sign out and sign back in for the changes to take effect.',
    };
  } catch (error: any) {
    console.error('Error setting up initial admin:', error);
    return { success: false, message: error.message || 'An unexpected error occurred.' };
  }
}
