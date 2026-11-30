import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { applyOverrides, contentVersion, onContentChange, type Override } from './items'

const KEY = 'scio.overrides.v1'

function cached(): Override[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
function store(list: Override[]) {
  localStorage.setItem(KEY, JSON.stringify(list))
  applyOverrides(list)
}

/** Apply the last known edits immediately (works offline). */
export function loadCachedOverrides() {
  const list = cached()
  if (list.length) applyOverrides(list)
}

/** Fetch the teacher's latest edits. */
export async function refreshOverrides() {
  if (!supabase) return
  const { data, error } = await supabase.from('content_overrides').select('item_id,kind,data,hidden,is_new,updated_at')
  if (error) return // table not created yet, or offline
  store(data as Override[])
}

export async function saveOverride(o: Omit<Override, 'updated_at'>) {
  const row = { ...o, updated_at: new Date().toISOString() }
  if (supabase) {
    const { error } = await supabase.from('content_overrides').upsert(row)
    if (error) throw error
  }
  store([...cached().filter((x) => x.item_id !== o.item_id), row])
}

/** Remove the teacher's edit → back to the built-in version (or delete a teacher-made item). */
export async function revertOverride(itemId: string) {
  if (supabase) {
    const { error } = await supabase.from('content_overrides').delete().eq('item_id', itemId)
    if (error) throw error
  }
  store(cached().filter((x) => x.item_id !== itemId))
}

export function useContentVersion() {
  return useSyncExternalStore(onContentChange, contentVersion)
}
