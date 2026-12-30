import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { CalendarError, type CalendarEventItem } from './calendarEvents';
import { scanCalendar } from './calendarAuth';
import { runAccountTask } from './autoSync';
import { supported, SyncMessage } from './vault';
import { uid } from './model';
import { Button, Card, Chip, Copy, Heading, useGenie, wrap } from './parts';

function mapOccasion(occasion: CalendarEventItem['occasion']) {
  if (occasion === 'Work') return 'Work';
  if (occasion === 'Casual') return 'Casual';
  return 'Festive';
}

export function CalendarSync() {
  const { d, go, change } = useGenie();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [items, setItems] = useState<CalendarEventItem[]>([]);
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);
  if (Platform.OS !== 'android' || !supported) return null;

  async function importEvents() {
    if (busy) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setItems([]);
    setMessage('Waiting for Google Calendar…');
    try {
      const found = await runAccountTask(() => scanCalendar(controller.signal));
      if (controller.signal.aborted) {
        setMessage('Scan stopped.');
        return;
      }
      setItems(found);
      setMessage(
        found.length
          ? `Found ${found.length} upcoming event${found.length === 1 ? '' : 's'}. Review and add below.`
          : 'No upcoming events found.',
      );
    } catch (error) {
      setMessage(
        controller.signal.aborted
          ? 'Scan stopped.'
          : error instanceof CalendarError || error instanceof SyncMessage
            ? error.message
            : 'Could not read Google Calendar. Check permissions or retry.',
      );
    } finally {
      setBusy(false);
      active.current = null;
    }
  }

  return (
    <Card>
      <Heading>Google Calendar</Heading>
      <Copy>
        Uses read-only permission (calendar.events.owned.readonly) to suggest outfits and packing lists
        for upcoming events. Nothing is added without your tap.
      </Copy>
      {!!message && <Copy>{message}</Copy>}
      {busy ? (
        <Button quiet title="Stop" run={() => active.current?.abort()} />
      ) : (
        <View style={wrap}>
          <Button quiet title="Import from Calendar" run={importEvents} />
          <Chip title="Privacy & backup" run={() => go('Privacy')} />
        </View>
      )}
      {items.map((ev) => {
        const exists = d.events.some(
          (x) => x.day === ev.startDate && x.name.trim().toLowerCase() === ev.title.toLowerCase(),
        );
        return (
          <View key={ev.id} style={{ gap: 6, marginTop: 6 }}>
            <Heading>{ev.title}</Heading>
            <Copy>
              {ev.startDate} · {ev.occasion}
              {ev.location ? ' · ' + ev.location : ''}
            </Copy>
            {exists ? (
              <Copy>Already in Events</Copy>
            ) : (
              <Button
                quiet
                title={ev.isTrip ? 'Add event (trip)' : 'Add to Events'}
                run={() => {
                  const id = uid();
                  change('Added ' + ev.title, (x) => {
                    x.events.unshift({
                      id,
                      name: ev.title,
                      day: ev.startDate,
                      occasion: mapOccasion(ev.occasion),
                    });
                  });
                }}
              />
            )}
          </View>
        );
      })}
    </Card>
  );
}
