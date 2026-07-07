// No cross-service name lookup wired yet (core and gamification only know
// memberIds, not display names — resolving those needs a call to the
// gateway's auth database, out of scope here) — this is a readable
// stand-in, not a real name.
export function shortMemberLabel(memberId: string): string {
  return `Membro ${memberId.slice(-4).toUpperCase()}`;
}
