import { supabase } from './supabaseClient.js';
export const playerPhotoUrl = path => path && supabase?.storage.from('player-submissions').getPublicUrl(path).data.publicUrl;
