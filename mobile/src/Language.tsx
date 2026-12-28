import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Badge, c, Icon, s, Section, Tap } from './ui';
import { Choices, Button, Card, Header, useGenie } from './parts';
import { groups, normal, copyFor, hasCopy, label, catalogue } from './languages';

export function LanguageSetting() {
  const { d, go } = useGenie();
  const language = copyFor(d.language).language;
  return (
    <Card>
      <Tap label="Language" onPress={() => go('Language')} style={s.row}>
        <Badge name="language" tone="sky" square />
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={s.room}>{language === 'Language' ? 'Language' : language + ' · Language'}</Text>
          <Text style={[s.body, { color: c.blue, lineHeight: 24 }]}>{label(d.language)}</Text>
        </View>
        <Icon name="chevron_right" color={c.slate} />
      </Tap>
      <Text style={s.small}>
        {d.language === 'English'
          ? 'Choose the language for Home and local search.'
          : hasCopy(d.language)
            ? 'Home and search use translated labels. Other screens may use English.'
            : 'Preference saved. Genie currently uses English for this language.'}
      </Text>
    </Card>
  );
}
export function Language() {
  const { d, change, back } = useGenie();
  const [query, set] = useState('');
  const [showMore, toggle] = useState(false);
  const key = normal(query);
  const [region, filter] = useState('All');
  const choose = (value: string) => {
    if (value !== d.language)
      change('Language · ' + value, (x) => {
        x.language = value;
      });
    back();
  };
  const matches = Object.entries(groups)
    .filter(
      ([name]) =>
        !!key ||
        region === 'All' ||
        (region === 'India' ? name !== 'International' : name === 'International'),
    )
    .map(([name, rows]) => ({
      name,
      rows: key ? rows.filter((row) => row.some((term) => normal(term).includes(key))) : rows,
    }))
    .filter((g) => g.rows.length);
  const custom =
    query.trim().length >= 2 &&
    !!key &&
    !catalogue.some((row) => row.slice(0, 2).some((v) => normal(v) === key));
  return (
    <>
      <Header title="Language" subtitle={label(d.language)} />
      <View style={{ gap: 10 }}>
        <View style={[s.glass, s.row, { paddingHorizontal: 16, borderRadius: 32 }]}>
          <Icon name="search" color={c.slate} />
          <TextInput
            value={query}
            maxLength={60}
            onChangeText={set}
            accessibilityLabel="Search languages"
            autoCapitalize="none"
            autoCorrect={false}
            style={[s.body, { flex: 1, padding: 0, minWidth: 0, minHeight: 50, lineHeight: 24 }]}
            placeholder="Search by name or script"
            placeholderTextColor={c.slate}
          />
          {!!query && (
            <Tap
              label="Clear search"
              onPress={() => set('')}
              style={[s.center, { width: 34, height: 40 }]}
            >
              <Icon name="close" />
            </Tap>
          )}
        </View>
        {!key && <Choices values={['All', 'India', 'International']} value={region} set={filter} />}
        <Text style={[s.small, { paddingHorizontal: 4 }]}>
          Tap to save. A globe marks languages with translated Home and search labels. Other choices use
          English.
        </Text>
      </View>
      {matches.map(({ name, rows }) => {
        const collapsed = name === 'More Indian languages' && !key && !showMore;
        return (
          <Section key={name} title={name.toUpperCase() + ' · ' + rows.length}>
            <Card tight>
              {(collapsed ? rows.slice(0, 6) : rows).map(([name, native], i) => {
                const selected = name === d.language;
                return (
                  <Pressable
                    key={name}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={name}
                    onPress={() => choose(name)}
                    style={({ pressed }) => [
                      s.row,
                      i > 0 && s.divider,
                      { paddingVertical: 12, minHeight: 54, opacity: pressed ? 0.6 : 1 },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      {!!native && native !== name && (
                        <Text
                          style={{
                            fontSize: 17,
                            lineHeight: 27,
                            color: selected ? c.blue : c.ink,
                            textAlign: 'left',
                          }}
                        >
                          {native}
                        </Text>
                      )}
                      <Text style={native && native !== name ? s.small : s.title}>{name}</Text>
                    </View>
                    {hasCopy(name) && <Icon name="language" size={16} color={c.slate} />}
                    <View
                      style={[
                        s.center,
                        {
                          backgroundColor: selected ? c.blue : 'transparent',
                          width: 23,
                          height: 23,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: selected ? c.blue : '#8FA8BD',
                        },
                      ]}
                    >
                      {selected && <Icon name="check" size={17} color="white" />}
                    </View>
                  </Pressable>
                );
              })}
            </Card>
            {collapsed && (
              <Button
                quiet
                title={'Show all ' + rows.length + ' regional choices'}
                run={() => toggle(true)}
              />
            )}
          </Section>
        );
      })}
      {!key && (
        <Text style={s.small}>
          Can’t find your language? Type its full name in the search box to save it as a preference.
        </Text>
      )}
      {custom && (
        <Card>
          <Text style={s.title}>Another language?</Text>
          <Text style={s.small}>
            Save this preference and use English until translations are available.
          </Text>
          <Button title={'Use “' + query.trim() + '”'} run={() => choose(query.trim())} />
        </Card>
      )}
      {!matches.length && !custom && (
        <Text style={s.body}>No results. Try typing the full language name.</Text>
      )}
    </>
  );
}
