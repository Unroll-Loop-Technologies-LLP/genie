import { hasPiece, PieceImage } from './Piece';
import { useContext, useRef } from 'react';
import { useWindowDimensions, Animated, Image, Pressable, Text, View } from 'react-native';
import { c, driver, Icon, Motion, Rise, Round, Row, s, Section, Tap, useFloat } from './ui';
import { useState } from 'react';
import {
  Header,
  Card,
  Button,
  Choices,
  Chip,
  Field,
  Copy,
  Heading,
  share,
  useGenie,
  wrap,
} from './parts';
import {
  away,
  byId,
  date,
  owned,
  available,
  icon,
  location,
  consumable,
  status,
  uid,
  type Item,
} from './model';
export const kit = [
  ['battery_charging_full', 'NP-FZ100 Battery (×2)'],
  ['camera', 'FE 24–70mm f/2.8 GM II'],
  ['sd_card', '160GB CFexpress Type A'],
] as const;

function CameraArt() {
  const float = useFloat(5500);
  const tilt = useRef(new Animated.ValueXY()).current;
  const motion = useContext(Motion);
  const spring = (x = 0, y = 0) =>
    Animated.spring(tilt, {
      toValue: { x, y },
      speed: 26,
      bounciness: 3,
      useNativeDriver: driver,
    }).start();
  const angle = (v: Animated.Value) =>
    v.interpolate({ inputRange: [-1, 1], outputRange: ['-5deg', '5deg'], extrapolate: 'clamp' });
  return (
    <View style={[s.center, { paddingVertical: 12 }]}>
      <Text
        accessible={false}
        style={{ position: 'absolute', fontFamily: 'Headline', fontSize: 54, color: '#00528433' }}
      >
        33 MP
      </Text>
      <Pressable
        style={{ width: '100%', maxWidth: 270 }}
        accessibilityLabel="Tilt the Sony A7 IV camera image"
        accessibilityRole="button"
        onPressIn={() => spring(1, -0.75)}
        onPressOut={() => spring()}
        onHoverIn={() => spring(-0.8, 0.6)}
        onHoverOut={() => spring()}
        onTouchMove={(e) => {
          const { locationX, locationY } = e.nativeEvent;
          spring(locationX / 135 - 1, 1 - locationY / 96);
        }}
      >
        <Animated.View
          style={{
            borderRadius: 18,
            boxShadow: '0px 22px 36px -14px rgba(0,51,84,.35)',
            transform: motion
              ? [
                  { perspective: 700 },
                  { translateY: Animated.multiply(float, -6) },
                  { rotateX: angle(tilt.y) },
                  { rotateY: angle(tilt.x) },
                ]
              : [],
          }}
        >
          <Image
            source={require('../assets/camera.png')}
            resizeMode="cover"
            style={{ height: 192, width: '100%', borderRadius: 18 }}
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}
const actions = [
  ['Move', 'drive_file_move', c.blue],
  ['Lend', 'handshake', c.amber],
  ['Edit', 'edit', c.slate],
] as const;

export function ItemView() {
  const { d, r, go, back, change, notice } = useGenie();
  const i = byId(d, r.id),
    small = useWindowDimensions().width < 360;
  const [name, set] = useState(''),
    [confirm, toggle] = useState(false),
    [history, include] = useState(false);
  const [part, select] = useState('');
  if (!i) return <Header title="Record unavailable" />;
  const update = (label: string, patch: Partial<Item>) =>
    change(i.name + ' · ' + label, (x) => {
      Object.assign(byId(x, i.id), patch);
    });
  if (r.page === 'Lend')
    return (
      <>
        <Header title={i.borrower ? 'Return item' : 'Lend item'} />
        <Card>
          <Heading>{i.name}</Heading>
          {i.borrower ? (
            <Copy>With {i.borrower}</Copy>
          ) : (
            <Field label="Borrower name" value={name} set={set} />
          )}
          <Button
            title={i.borrower ? 'Mark returned' : 'Save'}
            run={() => {
              if (!i.borrower && !name.trim()) return notice('Enter a borrower');
              update(i.borrower ? 'Returned from ' + i.borrower : 'Lent to ' + name, {
                borrower: i.borrower ? '' : name.trim(),
                updated: date(),
              });
              back();
            }}
          />
        </Card>
      </>
    );
  if (r.page === 'Handover') {
    const message = [
      i.name,
      history && i.bought ? 'Purchased ' + i.bought : '',
      history && i.warranty ? 'Warranty listed until ' + i.warranty : '',
    ]
      .filter(Boolean)
      .join('\n');
    return (
      <>
        <Header title="Share item" />
        <Card>
          <Heading>Handover preview</Heading>
          <Choices
            values={['Name only', 'Include dates']}
            value={history ? 'Include dates' : 'Name only'}
            set={(v) => include(v === 'Include dates')}
          />
          <Copy>{message}</Copy>
          <Text style={s.small}>
            Excludes receipts, price, serial number, photos, owner and location.
          </Text>
          <Button
            title="Share or copy"
            icon="ios_share"
            run={() =>
              share(i.name, message)
                .then(() => notice('Share dialog opened or text copied'))
                .catch(() => notice('Select the preview text to copy'))
            }
          />
        </Card>
        {available(i) && !away(d, i.id) && (
          <Card>
            <Copy>
              Only mark transferred after the recipient takes possession. This removes the item from your
              active inventory.
            </Copy>
            <Button
              warn
              quiet
              title={confirm ? 'Confirm ownership transfer' : 'Mark transferred'}
              run={() => {
                if (!confirm) return toggle(true);
                update('Ownership transferred', { state: 'Transferred', shared: false });
                back();
              }}
            />
          </Card>
        )}
      </>
    );
  }
  const fields = [
    ['Owner', i.state === 'Transferred' ? 'Transferred' : d.members[0].name],
    ['Warranty', i.warranty || 'Unknown'],
    ['Purchased', i.bought || 'Unknown'],
    ['Serial No.', i.serial || 'Not recorded'],
  ];
  const packed = away(d, i.id);
  const editable = owned(i) && !packed;
  return (
    <>
      <Rise style={s.between}>
        <Round name="arrow_back" label="Go back" onPress={back} />
        <Text accessibilityRole="header" style={s.metric}>
          Item Details
        </Text>
        <Round name="ios_share" label="Share item" onPress={() => go('Handover', i.id)} />
      </Rise>
      {i.id === 'sony' && i.state === 'Owned' ? (
        <Rise n={1} style={[s.glass, { padding: 16, gap: 12 }]}>
          <View style={[s.between, { flexWrap: 'wrap' }]}>
            <View style={[s.glass, s.pill]}>
              <Icon name="3d_rotation" size={15} />
              <Text style={[s.tag, { color: c.blue }]}>3D VIEW</Text>
            </View>
            <Tap
              style={[s.pill, { backgroundColor: '#C6DFFDBF', maxWidth: '100%' }]}
              onPress={() => (packed ? go('Trip', packed.id) : go('Space', i.room))}
            >
              <Icon name="location_on" color={c.slate} size={15} />
              <Text style={[s.tag, { flexShrink: 1 }]}>{location(i)}</Text>
            </Tap>
          </View>
          {i.photo ? (
            <Image source={{ uri: i.photo }} style={{ width: '100%', height: 192, borderRadius: 18 }} />
          ) : (
            <CameraArt />
          )}
          <View
            style={[
              s.row,
              {
                alignItems: small ? 'flex-start' : 'flex-end',
                flexDirection: small ? 'column' : 'row',
                paddingTop: 4,
              },
            ]}
          >
            <View style={{ flex: small ? undefined : 1, gap: 4 }}>
              <Text style={small ? s.page : s.large}>{i.name}</Text>
              <Text style={s.small}>{i.note}</Text>
            </View>
            <Text style={[s.metric, { color: c.blue }]}>{i.price}</Text>
          </View>
          {!!i.borrower && <Text style={[s.label, { color: c.warm }]}>On loan to {i.borrower}</Text>}
        </Rise>
      ) : (
        <Card>
          <View style={s.between}>
            <View style={[s.pill, { backgroundColor: c.sky }]}>
              <Icon name={icon(i)} size={16} />
              <Text style={s.label}>{i.kind}</Text>
            </View>
            <Text style={[s.label, { color: c.slate }]}>{i.shared ? 'Family' : 'Private'}</Text>
          </View>
          {hasPiece(i) ? (
            <View
              style={[s.center, { paddingVertical: 10, backgroundColor: 'white', borderRadius: 18 }]}
            >
              <PieceImage item={i} width={200} height={220} />
            </View>
          ) : (
            i.photo && (
              <Image
                source={{ uri: i.photo }}
                style={{ width: '100%', height: 176, borderRadius: 18 }}
              />
            )
          )}
          <Text style={s.large}>{i.name}</Text>
          {!!i.note && <Copy>{i.note}</Copy>}
          {!!i.price && <Heading>{i.price}</Heading>}
          <Text style={[s.title, { color: available(i) ? c.blue : c.warm }]}>{status(i)}</Text>
          {status(i) !== location(i) && (
            <Copy>
              {i.verified ? 'Last recorded' : 'Suggested'} · {location(i)}
            </Copy>
          )}
          <Text style={s.small}>
            {i.source} · Updated {i.updated}
          </Text>
          {consumable(i) && (
            <>
              <Copy>
                Purchased {i.amount || 'unknown'} · Remaining {i.left || 'unknown'}
                {i.expiry ? ' · Label ' + i.expiry : ''}
              </Copy>
              <Button quiet title="Manage in pantry" run={() => go('Pantry', i.id)} />
            </>
          )}
        </Card>
      )}
      {editable && (
        <Rise n={2} style={s.row}>
          {actions
            .filter(
              ([n]) =>
                n === 'Edit' ||
                (n === 'Move' && !i.borrower) ||
                (n === 'Lend' && (available(i) || i.borrower)),
            )
            .map(([name, icon, color]) => (
              <Tap
                key={name}
                onPress={() => go(name, i.id)}
                style={[s.center, s.glass, { paddingVertical: 12, flex: 1, borderRadius: 18, gap: 4 }]}
              >
                <Icon name={icon} color={color} />
                <Text style={s.label}>{name === 'Lend' && i.borrower ? 'Return' : name}</Text>
              </Tap>
            ))}
        </Rise>
      )}
      {packed && <Button title={'Packed for ' + packed.name} run={() => go('Trip', packed.id)} />}
      {!i.verified && owned(i) && <Button title="Review location" run={() => go('Review')} />}
      {editable && !i.borrower && (
        <View style={wrap}>
          {i.kind === 'Clothing' && (
            <Chip
              title={i.laundry ? 'Laundry done' : 'In laundry'}
              run={() => update('Laundry status', { laundry: !i.laundry })}
            />
          )}
          {(i.kind === 'Clothing' || i.kind === 'Accessory') && available(i) && (
            <Chip
              title="Try on"
              run={() => go('Wardrobe', '', i.kind === 'Accessory' ? i.id : i.style || i.id)}
            />
          )}
          <Chip
            title={i.lost ? 'Mark found' : 'Mark missing'}
            run={() => update(i.lost ? 'Found' : 'Missing', { lost: !i.lost })}
          />
          {available(i) && <Chip title="Add to trip" run={() => go('Trips', i.id)} />}
        </View>
      )}
      <Section title="DETAILS & WARRANTY">
        <Card>
          {[0, 2].map((n) => (
            <View key={n} style={s.row}>
              {fields.slice(n, n + 2).map(([label, value]) => (
                <View key={label} style={{ flex: 1, gap: 4 }}>
                  <Text style={s.tag}>{label}</Text>
                  <Text
                    selectable
                    style={[
                      s.title,
                      label === 'Warranty' && { color: c.warm },
                      label === 'Serial No.' && { fontFamily: 'Mono', fontSize: 12 },
                    ]}
                  >
                    {value}
                  </Text>
                </View>
              ))}
            </View>
          ))}
          {owned(i) && (
            <>
              <Text style={s.small}>
                Contact the brand directly. Recording a claim here only updates your inventory.
              </Text>
              <Button
                quiet
                title={i.claim ? 'Claim recorded · Clear' : 'Warranty raised'}
                run={() => update(i.claim ? 'Cleared claim' : 'Warranty raised', { claim: !i.claim })}
              />
            </>
          )}
        </Card>
      </Section>
      {i.id === 'sony' && (
        <Section title="INCLUDED IN KIT">
          <Card tight>
            {kit.map(([ic, n], j) => (
              <Row
                key={n}
                index={j}
                icon={ic}
                title={n}
                note={part === n ? location(i) : undefined}
                onPress={() => select(part === n ? '' : n)}
              />
            ))}
          </Card>
        </Section>
      )}
      <Section title="PURCHASE HISTORY">
        <Card>
          <Heading>
            {i.source}
            {i.receipt ? ' · ' + i.receipt : ''}
          </Heading>
          <Copy>
            {i.state}
            {i.returnBy ? ' · Return by ' + i.returnBy : ''}
          </Copy>
          {!!i.previous && <Chip title="Original item" run={() => go('Details', i.previous)} />}
          {d.items
            .filter((x) => x.previous === i.id)
            .map((x) => (
              <Chip key={x.id} title={'Replacement · ' + x.name} run={() => go('Details', x.id)} />
            ))}
          {editable && !i.borrower && (
            <View style={wrap}>
              {i.state === 'Owned' ? (
                <>
                  <Button
                    quiet
                    title="Start return"
                    run={() => update('Return requested', { state: 'Return requested' })}
                  />
                  <Button
                    quiet
                    title="Request replacement"
                    run={() => update('Replacement requested', { state: 'Replacement due' })}
                  />
                </>
              ) : (
                <Button
                  quiet
                  title="Cancel request"
                  run={() => update('Request cancelled', { state: 'Owned' })}
                />
              )}
              {i.state === 'Return requested' && (
                <Button
                  title="Confirm returned"
                  run={() => update('Returned', { state: 'Returned', shared: false })}
                />
              )}
              {i.state === 'Replacement due' && (
                <Button
                  title="Replacement received"
                  run={() => {
                    const id = uid();
                    change('Replaced ' + i.name, (x) => {
                      Object.assign(byId(x, i.id), { state: 'Replaced', shared: false });
                      x.items.unshift({
                        ...i,
                        id,
                        state: 'Owned',
                        verified: false,
                        previous: i.id,
                        serial: '',
                        barcode: '',
                        updated: date(),
                        claim: false,
                        photo: undefined,
                        returnBy: '',
                        warranty: '',
                      });
                    });
                    go('Details', id);
                  }}
                />
              )}
            </View>
          )}
          {i.state === 'Returned' &&
            (i.refund ? (
              <Copy>Refund received</Copy>
            ) : (
              <Button title="Confirm refund" run={() => update('Refund received', { refund: true })} />
            ))}
          <Text style={s.small}>
            These actions track what happened with the seller. No request is sent.
          </Text>
        </Card>
      </Section>
    </>
  );
}
