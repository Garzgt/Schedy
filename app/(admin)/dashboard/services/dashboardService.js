import { supabase } from '@/lib/supabaseClient';

export async function getDashboardStats() {
  try {
    const [
      { count: programsCount },
      { count: sectionsCount },
      { count: teachersCount },
      { count: venuesCount },
      { count: schedulesCount },
      { count: issuesCount },
      { count: unassignedCount },
    ] = await Promise.all([
      supabase.from('programs').select('*', { count: 'exact', head: true }),
      supabase.from('sections').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('teachers').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('venues').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('schedule_entries').select('*', { count: 'exact', head: true }),
      supabase.from('schedule_conflicts').select('*', { count: 'exact', head: true }).eq('is_resolved', false),
      supabase.from('schedule_entries').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);

    return {
      programs: programsCount ?? 0,
      sections: sectionsCount ?? 0,
      teachers: teachersCount ?? 0,
      venues: venuesCount ?? 0,
      schedules: schedulesCount ?? 0,
      issues: issuesCount ?? 0,
      unassigned: unassignedCount ?? 0,
    };
  } catch (err) {
    console.error('[getDashboardStats] error:', err);
    return {
      programs: 0,
      sections: 0,
      teachers: 0,
      venues: 0,
      schedules: 0,
      issues: 0,
      unassigned: 0,
    };
  }
}

export async function getActiveTerm() {
  try {
    console.log('[getActiveTerm] Fetching active term...');
    
    const { data, error } = await supabase
      .from('academic_terms')
      .select('id, academic_year, semester, status')
      .eq('status', 'active')
      .maybeSingle();

    console.log('[getActiveTerm] Query result - data:', data, 'error:', error);

    if (error) throw error;
    return data ?? null;
  } catch (err) {
    console.error('[getActiveTerm] error:', err);
    return null;
  }
}

export async function getRecentIssues() {
  try {
    const { data, error } = await supabase
      .from('schedule_conflicts')
      .select(`
        id,
        conflict_type,
        description,
        is_resolved,
        created_at,
        entry_a_id,
        entry_b_id
      `)
      .eq('is_resolved', false)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) throw error;
    return data ?? [];
  } catch (err) {
    console.error('[getRecentIssues] error:', err);
    return [];
  }
}