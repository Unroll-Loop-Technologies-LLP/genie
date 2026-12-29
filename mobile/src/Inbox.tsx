import { wardrobeOrders, wardrobeGroup } from './purchaseWardrobe';
import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import {
  suggest,
  canApply,
  importDeliveries,
  linked,
  processed,
  purchased,
  recordEvent,
  type Discovery,
} from './discovery';
import { MailError, type MailPage } from './gmail';
import { scanGoogle } from './gmailAuth';
import { supported, SyncMessage } from './vault';
import { Button, Card, Chip, Copy, Heading, useGenie, wrap } from './parts';
import { runAccountTask } from './autoSync';

export function Inbox({ review }: { review: (h: Discovery) => void }) {
  const { d, go, change, r } = useGenie();
  const [expanded, open] = useState(r.arg === 'gmail'),
    [auto, toggle] = useState(false);
  const [message, show] = useState(''),
    [page, results] = useState<MailPage>(),
    [busy, wait] = useState(false);
  const [selected, choose] = useState('');
  const active = useRef<AbortController | null>(null);
  const latest = useRef(d);
  latest.current = d;

  useEffect(() => () => active.current?.abort(), []);
  if (Platform.OS !== 'android' || !supported) return null;
  async function scan(next = '') {
    if (busy) return;
    const controller = new AbortController();
    active.current = controller;
    const limit = setTimeout(() => controller.abort(), 120000);
    wait(true);
    results(undefined);
    show('Waiting for Google…');
    choose('');
    try {
      const result = await runAccountTask(() =>
        scanGoogle(next, controller.signal, (i, n) => show('Reading message ' + i + ' of ' + n)),
      );
      if (controller.signal.aborted) {
        show('Scan stopped.');
        return;
      }
      results(result);
      const fashionLines = result.hits
        .filter(purchased)
        .flatMap((hit) => hit.lines)
        .filter(
          (line) => !!wardrobeGroup({ name: line.name, ...suggest(latest.current, line.name) }),
        ).length;
      const count = auto
        ? importDeliveries(
            {
              ...latest.current,
              items: [...latest.current.items],
              receipts: [...latest.current.receipts],
            },
            result.hits,
          )
        : 0;
      if (count)
        change('Added ' + count + ' deliveries from Gmail', (x) => {
          importDeliveries(x, result.hits);
        });
      show(
        result.checked +
          ' checked · ' +
          result.hits.length +
          ' matched · ' +
          fashionLines +
          ' wardrobe lines · ' +
          count +
          ' added · ' +
          result.skipped +
          ' skipped. ' +
          (count ? 'Review suggested locations.' : 'Review matches below.'),
      );
    } catch (error) {
      show(
        controller.signal.aborted
          ? 'Scan stopped.'
          : error instanceof MailError || error instanceof SyncMessage
            ? error.message
            : 'Could not read Gmail. Check Google permissions or retry.',
      );
    } finally {
      clearTimeout(limit);
      wait(false);
      active.current = null;
    }
  }
  return (
    <Card>
      <Heading>Find purchases in Gmail</Heading>
      {!expanded ? (
        <Button quiet title="Connect Gmail" run={() => open(true)} />
      ) : (
        <>
          <Copy>
            Google’s read-only permission covers your mailbox. Genie only searches purchase messages from
            supported stores when you scan. It reads up to 15 per page on this phone, skipping
            attachments and large messages. Google access tokens and email bodies stay out of Genie sync.
          </Copy>
          <Copy>
            Amazon India, Flipkart, Myntra, Ajio, BigBasket, Blinkit, Zepto, Swiggy and Croma. Manage
            access in your Google Account.
          </Copy>
          <Chip
            title="Automatically add recognised deliveries"
            on={auto}
            run={() => {
              if (!busy) toggle(!auto);
            }}
          />
          {auto && (
            <Copy warm>
              New, matched delivery lines are saved on this scan. Duplicates, returns and replacements
              require review. Imported items follow your sync settings.
            </Copy>
          )}
          {!!message && <Copy>{message}</Copy>}
          {busy ? (
            <Button quiet title="Stop scan" run={() => active.current?.abort()} />
          ) : (
            <>
              <Button title="Scan Gmail" run={() => scan()} />
              <View style={wrap}>
                <Chip title="Privacy & backup" run={() => go('Privacy')} />
                {wardrobeOrders(d).length > 0 && (
                  <Chip title="View wardrobe purchases" run={() => go('Wardrobe', '', 'purchases')} />
                )}
                <Chip title="Review locations" run={() => go('Review')} />
                <Chip
                  title="Close scan"
                  run={() => {
                    open(false);
                    results(undefined);
                    show('');
                    choose('');
                    toggle(false);
                  }}
                />
              </View>
              {page?.hits.map((hit) => {
                const matches = linked(d, hit);
                const seen =
                  processed(d, hit) ||
                  (!purchased(hit) && matches.length > 0 && matches.every((i) => processed(d, hit, i)));
                const possible = matches.filter((i) => canApply(d, hit, i));
                return (
                  <View key={hit.key} style={{ gap: 8 }}>
                    <Heading>
                      {hit.source} · {hit.event}
                    </Heading>
                    <Copy>
                      {hit.reference || 'Reference missing'} · {hit.day}
                    </Copy>
                    {seen ? (
                      <Copy>Already processed</Copy>
                    ) : purchased(hit) ? (
                      <>
                        <Copy>
                          {hit.lines
                            .map((l) => {
                              const group = wardrobeGroup({ name: l.name, ...suggest(d, l.name) });
                              return group ? l.name + ' · Wardrobe / ' + group : l.name;
                            })
                            .join('\n') || 'No clear product lines. Add the details manually.'}
                        </Copy>
                        {matches.length ? (
                          <Copy>Order already in inventory</Copy>
                        ) : (
                          <Button
                            quiet
                            title="Review purchase"
                            run={() => {
                              review(hit);
                              open(false);
                              toggle(false);
                            }}
                          />
                        )}
                      </>
                    ) : (
                      <>
                        {hit.lines.length > 0 && <Copy>{hit.lines.map((l) => l.name).join(', ')}</Copy>}
                        {!possible.length && (
                          <Copy>
                            No eligible match. Check the original order or apply the earlier update
                            first.
                          </Copy>
                        )}
                        {possible.map((item) => (
                          <View key={item.id} style={{ gap: 6 }}>
                            <Button
                              quiet
                              title={item.name + ' · ' + item.state}
                              run={() => choose(hit.key + '/' + item.id)}
                            />
                            {selected === hit.key + '/' + item.id && (
                              <>
                                <Copy warm>
                                  Apply “{hit.event}” to {item.name}? Check the product and order number
                                  first.
                                </Copy>
                                <Button
                                  title="Confirm update"
                                  run={() => {
                                    change(hit.event + ' · ' + item.name, (x) =>
                                      recordEvent(x, hit, item.id),
                                    );
                                    choose('');
                                  }}
                                />
                                <Button quiet title="Cancel" run={() => choose('')} />
                              </>
                            )}
                          </View>
                        ))}
                      </>
                    )}
                  </View>
                );
              })}
              {page?.next && <Button quiet title="Scan older messages" run={() => scan(page.next)} />}
            </>
          )}
        </>
      )}
    </Card>
  );
}
