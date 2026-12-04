/**
 * Cobba the clam, the planner's mascot: what he says about the plan.
 * Pure, so the lines can be tested.
 */
import { stopCount, type Plan } from './plan.ts';

export type CobbaEvent =
  | { kind: 'hello' }
  | { kind: 'added'; name: string; day: number }
  | { kind: 'moved'; name: string; day: number }
  | { kind: 'removed'; name: string }
  | { kind: 'cleared' }
  | { kind: 'shared'; ok: boolean }
  | { kind: 'days'; count: number };

export function cobbaSays(event: CobbaEvent, plan: Plan, majorIds: readonly string[]): string {
  const planned = new Set(plan.days.flatMap((d) => d.stops));
  const total = stopCount(plan);
  switch (event.kind) {
    case 'hello':
      return total === 0 ? 'Drag a place onto a day. Or press the plus. I am a clam, I will not judge.' : `Welcome back. ${total} ${total === 1 ? 'stop' : 'stops'} planned so far.`;
    case 'added': {
      const stops = plan.days[event.day]?.stops.length ?? 0;
      if (majorIds.length > 0 && majorIds.every((id) => planned.has(id))) return 'Every headline sight is in. Proper Donostia.';
      if (stops >= 5) return `${stops} stops on Day ${event.day + 1}? Leave room for pintxos.`;
      return `${event.name}, Day ${event.day + 1}. Noted.`;
    }
    case 'moved':
      return `${event.name} moves to Day ${event.day + 1}.`;
    case 'removed':
      return total === 0 ? 'A blank shell again.' : `${event.name} is off the list.`;
    case 'cleared':
      return 'A blank shell. Start again.';
    case 'shared':
      return event.ok ? 'Share link copied. Send it to the group.' : 'Copy the link from the box below.';
    case 'days':
      return `${event.count} ${event.count === 1 ? 'day' : 'days'} it is. Nothing was thrown away.`;
  }
}
