import { VaultSync } from './VaultSync';
import { LanguageSetting } from './Language';
import * as Sharing from 'expo-sharing';
import { Paths } from 'expo-file-system';
import { useState } from 'react';
import { View, Text, Platform } from 'react-native';
import { File } from 'expo-file-system';
import { getDocumentAsync } from 'expo-document-picker';
import { addOnce, database, date, fresh, lower, owned, reminders, type Data } from './model';
import { Button, Chip, Card, Copy, Choices, Header, Heading, Field, Items, useGenie } from './parts';
import { Badge, c, s, Section, Row } from './ui';

export function Activity() {
  const { d, go, change, undo, canUndo } = useGenie();
  const tasks = reminders(d);
  return (
    <>
      <Header subtitle="Reminders & recent changes" />
      {canUndo && <Button title="Undo last change" icon="undo" run={undo} />}
      <Section title="UP NEXT">
        {d.tasks.map((t) => (
          <Card key={t}>
            <Heading>{t}</Heading>
            <Button
              quiet
              title="Done"
              run={() =>
                change('Completed task', (x) => {
                  x.tasks = x.tasks.filter((v) => v !== t);
                })
              }
            />
          </Card>
        ))}
        {d.events
          .filter((e) => e.day >= date() && !d.looks.some((l) => l.event === e.id))
          .slice(0, 1)
          .map((e) => (
            <Card tight key={e.id}>
              <Row
                icon="event"
                title={e.name}
                note={e.day + ' · Plan an outfit'}
                onPress={() => go('Wardrobe', '', e.id)}
              />
            </Card>
          ))}
        {tasks.map((t) => (
          <Card key={t.key}>
            <Row
              title={t.title}
              note={t.note}
              icon="notifications"
              tone="warm"
              onPress={() => go('Details', t.id)}
            />
            <Button
              quiet
              title="Dismiss reminder"
              run={() => change('Dismissed ' + t.title, (x) => addOnce(x.muted, t.key))}
            />
          </Card>
        ))}
        {!tasks.length && !d.tasks.length && <Copy>No open item reminders.</Copy>}
      </Section>
      <Section title="HISTORY">
        <Card>
          {!d.history.length && <Copy>Your changes will appear here.</Copy>}
          {d.history.map((h, n) => (
            <View key={n}>
              <Text style={s.title}>{h.label}</Text>
              <Text style={s.small}>{new Date(h.when).toLocaleString()}</Text>
            </View>
          ))}
        </Card>
      </Section>
    </>
  );
}
export function Family() {
  const { d, change, notice } = useGenie();
  const [name, set] = useState(''),
    [role, choose] = useState('Adult');
  return (
    <>
      <Header subtitle="Household preview · This device" />
      <Card>
        <Heading>{d.members.length} household members</Heading>
        <Copy>
          Familia supports four adults and four children. This preview stores household labels locally.
          No invitations or records leave this device.
        </Copy>
        {d.members.map((m, i) => (
          <View key={m.name} style={s.row}>
            <Badge name="person" />
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{m.name}</Text>
              <Text style={s.small}>{i ? (m.child ? 'Child' : 'Adult') : 'Owner'}</Text>
            </View>
            {i > 0 && (
              <Chip
                title="Remove"
                run={() =>
                  change('Removed ' + m.name, (x) => {
                    x.members.splice(i, 1);
                  })
                }
              />
            )}
          </View>
        ))}
      </Card>
      <Card>
        <Field label="Member name" value={name} set={set} />
        <Choices values={['Adult', 'Child']} value={role} set={choose} />
        <Button
          title="Add member"
          run={() => {
            const child = role === 'Child';
            if (!name.trim() || d.members.some((m) => lower(m.name) === lower(name)))
              return notice('Enter a new member name');
            if (d.members.filter((m) => m.child === child).length >= 4)
              return notice('This group already has four members');
            change('Added ' + name, (x) => {
              x.members.push({ name: name.trim(), child });
            });
            set('');
          }}
        />
      </Card>
      <Section title="FAMILY INVENTORY">
        <Copy>Set an item to Family in Edit to include it here.</Copy>
        <Items items={d.items.filter((i) => i.shared && owned(i))} />
      </Section>
    </>
  );
}
const tiers = [
  ['Free', '₹0', 'Full inventory and limited AI'],
  ['Free + BYOK', '₹0', 'Bring provider access. Provider fees may apply.'],
  ['Pro', '₹199 / month', 'Higher AI limits, inbox and calendar features, backup and try-on credits'],
  [
    'Pay as you go',
    'Quarterly',
    'Usage only. One AutoPay registration, billed quarterly. Annual commitment saves 20% on eligible usage.',
  ],
  ['Familia', '₹2,000 / year', 'Shared allowance for up to four adults and four children'],
];
export function Plans() {
  const { d, change, notice } = useGenie();
  const [amount, set] = useState('300'),
    [limit, cap] = useState(d.limit);
  const estimate = Number(amount) * (d.annual ? 0.8 : 1);
  return (
    <>
      <Header title="Plans & usage" />
      <Card>
        <Text style={s.tag}>PLAN PREVIEW · NO BILLING</Text>
        <Text style={s.large}>{d.plan}</Text>
        <Copy>{d.items.filter(owned).length} items · ₹0 charged</Copy>
        <Copy>
          Inventory, manual updates and exports stay free. AI allowances are pending. This preview never
          charges a payment method.
        </Copy>
      </Card>
      {tiers.map(([title, rate, detail]) => (
        <Card key={title}>
          <View style={s.between}>
            <Heading>{title}</Heading>
            <Text style={s.label}>{rate}</Text>
          </View>
          <Copy>{detail}</Copy>
          {title === 'Free + BYOK' && (
            <Choices
              values={['OpenAI GPT', 'Claude', 'Gemini', 'Custom']}
              value={d.provider}
              set={(v) =>
                change('Provider preference', (x) => {
                  x.provider = v;
                })
              }
            />
          )}
          {title === 'Pay as you go' && (
            <>
              <Field label="Example quarterly usage · ₹" value={amount} set={set} />
              <Choices
                values={['Standard', 'Annual commitment']}
                value={d.annual ? 'Annual commitment' : 'Standard'}
                set={(v) =>
                  change('Updated commitment preview', (x) => {
                    x.annual = v !== 'Standard';
                  })
                }
              />
              <Heading>
                {Number.isFinite(estimate) && estimate >= 0
                  ? 'Estimated ₹' + estimate.toFixed(2)
                  : 'Check usage amount'}
              </Heading>
              <Field label="Quarterly spending limit · ₹" value={limit} set={cap} />
              <Button
                quiet
                title="Save limit"
                run={() => {
                  if (!/^\d{1,7}$/.test(limit)) return notice('Enter whole rupees');
                  change('Saved spending limit', (x) => {
                    x.limit = limit;
                  });
                }}
              />
              {estimate > Number(d.limit) && <Copy warm>Above your saved limit of ₹{d.limit}</Copy>}
            </>
          )}
          {title === d.plan ? (
            <Text style={[s.label, { color: c.blue }]}>Selected for preview</Text>
          ) : (
            <Button
              quiet
              title={'Preview ' + title}
              run={() =>
                change('Previewing ' + title, (x) => {
                  x.plan = title;
                })
              }
            />
          )}
        </Card>
      ))}
    </>
  );
}

export function Assistants() {
  const { d, change, notice } = useGenie();
  const [tool, set] = useState('ChatGPT'),
    [share, choose] = useState('Count only'),
    [reply, write] = useState(''),
    [approved, approve] = useState('');
  const list = d.items.filter((i) => i.shared && owned(i));
  const payload =
    share === 'Count only'
      ? list.length + ' shared items'
      : list.map((i) => i.name).join(', ') || 'No shared items';
  const key = tool + ' · ' + payload;
  const enabled = d.routes.includes(tool);
  return (
    <>
      <Header subtitle="Private handoff preview" />
      <Card>
        <Choices
          values={['ChatGPT', 'Claude', 'Alexa', 'Google Assistant', 'Siri']}
          value={tool}
          set={(v) => {
            set(v);
            approve('');
            write('');
          }}
        />
        <Copy>
          Simulate a request locally. Live plugins, speakers and provider accounts are disconnected.
          Private items, locations and photos are excluded.
        </Copy>
        <Button
          title={enabled ? 'Revoke preview access' : 'Enable preview access'}
          run={() => {
            approve('');
            change(tool + ' preview access changed', (x) => {
              x.routes = enabled ? x.routes.filter((v) => v !== tool) : [...x.routes, tool];
            });
          }}
        />
      </Card>
      {enabled && (
        <Card>
          <Heading>Review exact request</Heading>
          <Choices
            values={['Count only', 'Shared names']}
            value={share}
            set={(v) => {
              choose(v);
              approve('');
            }}
          />
          <Copy>{key}</Copy>
          {approved === key ? (
            <>
              <Field label="Paste a sample reply" value={reply} set={write} multi />
              <Button
                title="Keep as unverified"
                run={() => {
                  if (!reply.trim()) return notice('Paste a reply first');
                  change('Added unverified reply', (x) => {
                    x.external.unshift(tool + ' · ' + reply.slice(0, 2048));
                  });
                  write('');
                  approve('');
                }}
              />
            </>
          ) : (
            <Button title="Approve local preview" run={() => approve(key)} />
          )}
        </Card>
      )}
      {d.external.map((text, n) => (
        <Card key={n}>
          <Text style={s.tag}>External AI · Unverified</Text>
          <Copy>{text}</Copy>
          <Button
            quiet
            title="Delete reply"
            run={() =>
              change('Removed reply', (x) => {
                x.external.splice(n, 1);
              })
            }
          />
        </Card>
      ))}
    </>
  );
}

export function Privacy() {
  const { d, reset, notice, go, warning } = useGenie();
  const [candidate, stage] = useState<Data | null>(null),
    [operation, set] = useState('');
  async function save() {
    try {
      const body = JSON.stringify(d);
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'Genie-' + date() + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
      } else {
        const out = new File(Paths.cache, 'genie-' + date() + '.json');
        out.create({ overwrite: true });
        out.write(body);
        await Sharing.shareAsync(out.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Save a private backup',
        });
      }
    } catch {
      notice('Could not export the backup');
    }
  }
  async function restore() {
    try {
      const result = await getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      if (!file.size || file.size > 8000000) return notice('Choose a Genie JSON backup under 8 MB');
      const body = Platform.OS === 'web' ? await file.file!.text() : await new File(file.uri).text();
      stage(database.parse(JSON.parse(body)));
      set('Restore backup');
    } catch {
      notice('Invalid Genie backup. No changes made.');
    }
  }
  return (
    <>
      <Header title="Privacy & backup" />
      <VaultSync
        onRestore={(value) => {
          stage(value);
          set('Restore synced copy');
        }}
      />
      <Card>
        <Badge name="cloud_off" tone="sky" />
        <Heading>On this device</Heading>
        <Copy>
          {d.sample ? 'Includes sample records. ' : ''}Your collection stays on this device until you
          choose to sync or export it. Clearing app or browser data removes it. Keep a backup somewhere
          private.
        </Copy>
        {!!warning && <Copy warm>{warning}</Copy>}
        <Copy>
          Backups contain unencrypted private records, photos and history. Restoring replaces the entire
          collection.
        </Copy>
        <Button icon="download" title="Export backup" run={save} />
        <Button quiet icon="upload" title="Restore from file" run={restore} />
      </Card>
      <Card>
        <Heading>Connections</Heading>
        <Copy>
          Gmail, Outlook, calendar, cloud recovery and live AI are disconnected. The camera and photo
          picker request access when you use them.
        </Copy>
        <Button quiet title="Review assistant previews" run={() => go('Assistants')} />
      </Card>
      <Card>
        <Heading>Replace local data</Heading>
        <Button
          quiet
          title="Load sample collection"
          run={() => {
            stage(fresh());
            set('Load samples');
          }}
        />
        <Button
          quiet
          warn
          title="Clear all & start empty"
          run={() => {
            stage(fresh(false));
            set('Clear all');
          }}
        />
        {candidate && (
          <>
            <Copy warm>
              {operation} will replace all current records with {candidate.items.length} items. This
              cannot be undone.
            </Copy>
            <Button warn title={'Confirm · ' + operation} run={() => reset(candidate)} />
            <Button quiet title="Cancel" run={() => stage(null)} />
          </>
        )}
      </Card>
    </>
  );
}
export function Preferences() {
  const { d, r, go, change, notice } = useGenie();
  const [name, set] = useState(d.members[0].name),
    [phrase, word] = useState(r.arg),
    [item, pick] = useState(r.id || d.items[0]?.id || '');
  const [feedback, note] = useState('');
  if (r.page === 'Help')
    return (
      <>
        <Header title="Help & feedback" />
        <Card>
          <Heading>Report a mistake</Heading>
          <Copy>Keep a correction task in Activity. Nothing is sent to support.</Copy>
          <Field label="Describe the issue" value={feedback} set={note} multi />
          <Button
            title="Save feedback locally"
            run={() => {
              if (!feedback.trim()) return notice('Add a description');
              change('Saved feedback', (x) => addOnce(x.tasks, 'Review · ' + feedback.slice(0, 500)));
              note('');
            }}
          />
        </Card>
        <Button title="Review activity" run={() => go('Activity')} />
        <Button quiet title="Privacy & backup" run={() => go('Privacy')} />
      </>
    );
  return (
    <>
      <Header title="Settings" />
      <LanguageSetting />
      <Card>
        <Field label="Display name" value={name} set={set} />
        <Button
          title="Save name"
          run={() => {
            if (name.trim())
              change('Updated profile', (x) => {
                x.members[0].name = name.trim();
              });
          }}
        />
      </Card>
      <Card>
        <Heading>Remember a phrase</Heading>
        <Field label="Nickname or phrase" value={phrase} set={word} />
        <Choices
          scroll
          values={d.items.filter(owned).map((i) => i.name)}
          value={d.items.find((i) => i.id === item)?.name || ''}
          set={(name) => pick(d.items.find((i) => i.name === name && owned(i))!.id)}
        />
        <Button
          title="Remember for future searches"
          run={() => {
            if (!phrase.trim() || !item) return notice('Choose an item and phrase');
            change('Saved phrase', (x) => {
              x.prefs = x.prefs.filter((p) => lower(p.phrase) !== lower(phrase));
              x.prefs.push({ phrase: phrase.trim(), id: item });
            });
            word('');
          }}
        />
        {d.prefs.map((p, n) => (
          <Button
            key={p.phrase}
            quiet
            title={'Forget “' + p.phrase + '”'}
            run={() =>
              change('Forgot phrase', (x) => {
                x.prefs.splice(n, 1);
              })
            }
          />
        ))}
      </Card>
      <Button
        quiet
        title="Restore dismissed reminders"
        run={() =>
          change('Restored reminders', (x) => {
            x.muted = [];
          })
        }
      />
    </>
  );
}
