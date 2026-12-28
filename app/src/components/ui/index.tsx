import React, { ReactNode, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  X,
} from 'lucide-react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Box, Colors } from '../../theme';
import { Button, Input, SearchBar } from '../common';
import { dayInput, errorText, isoDay } from '../../utils';

// ── Header ────────────────────────────────────────────────────────────────
export const ScreenHeader = ({
  title,
  onBack,
  icon,
  right,
}: {
  title: string;
  onBack?: () => void;
  icon?: ReactNode;
  right?: ReactNode;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.header, { paddingTop: insets.top + 12 }]}>
      <View style={s.headerLeft}>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <ChevronLeft size={24} color={Colors.black} />
          </TouchableOpacity>
        ) : (
          icon
        )}
        <Text style={s.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
};

/** Every native stack uses this header. */
export const stackScreenOptions = {
  header: ({ navigation, options, route, back }: any) => (
    <ScreenHeader
      title={options.title ?? route.name}
      onBack={back ? navigation.goBack : undefined}
      right={options.headerRight?.({ canGoBack: !!back })}
    />
  ),
  contentStyle: { backgroundColor: Colors.background },
};

// ── States ────────────────────────────────────────────────────────────────
export const ErrorState = ({ error, onRetry }: { error: any; onRetry?: () => void }) => (
  <View style={s.errorBox}>
    <AlertTriangle size={28} color={Colors.destructive} />
    <Text style={s.errorText}>{errorText(error, 'Could not load this.')}</Text>
    {onRetry && <Button label="Try again" size="sm" variant="outline" onPress={onRetry} />}
  </View>
);

export const InfoRow = ({ label, value }: { label: string; value?: any }) =>
  value === undefined || value === null || value === '' ? null : (
    <View style={s.infoRow}>
      <Text style={s.infoLabel}>{label}</Text>
      <Text style={s.infoValue} selectable>
        {String(value)}
      </Text>
    </View>
  );

export const Bar = ({ value, color = Colors.primary }: { value: number; color?: string }) => (
  <View style={s.barTrack}>
    <View
      style={[
        s.barFill,
        { width: `${Math.min(100, Math.max(0, value || 0))}%`, backgroundColor: color },
      ]}
    />
  </View>
);

// ── Sheet ─────────────────────────────────────────────────────────────────
export const Sheet = ({
  visible,
  title,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={s.sheetWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={s.sheetBackdrop}
          activeOpacity={1}
          onPress={onClose}
          accessibilityLabel="Close"
        />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={s.sheetHead}>
            <Text style={s.sheetTitle} numberOfLines={1}>
              {title}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={12} accessibilityLabel="Close">
              <X size={22} color={Colors.black} />
            </TouchableOpacity>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={s.sheetBody}
          >
            {children}
          </ScrollView>
          {footer && <View style={s.sheetFoot}>{footer}</View>}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ── Fields ────────────────────────────────────────────────────────────────
export type Option = { label: string; value: string };

const FieldBox = ({
  label,
  text,
  placeholder,
  icon,
  onPress,
}: {
  label?: string;
  text?: string;
  placeholder: string;
  icon: ReactNode;
  onPress: () => void;
}) => (
  <View style={s.field}>
    {!!label && <Text style={s.label}>{label}</Text>}
    <TouchableOpacity
      style={s.fieldBox}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label || placeholder}
    >
      <Text style={[s.fieldText, !text && { color: Colors.gray400 }]} numberOfLines={2}>
        {text || placeholder}
      </Text>
      {icon}
    </TouchableOpacity>
  </View>
);

export const SelectField = ({
  label,
  value,
  options,
  onChange,
  placeholder = 'Choose…',
}: {
  label?: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  placeholder?: string;
}) => {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const shown = q
    ? options.filter(o => o.label.toLowerCase().includes(q.toLowerCase()))
    : options;
  return (
    <>
      <FieldBox
        label={label}
        text={options.find(o => o.value === value)?.label || value}
        placeholder={placeholder}
        icon={<ChevronDown size={16} color={Colors.black} />}
        onPress={() => {
          setQ('');
          setOpen(true);
        }}
      />
      <Sheet visible={open} title={label || placeholder} onClose={() => setOpen(false)}>
        {options.length > 8 && <SearchBar value={q} onChangeText={setQ} />}
        {shown.slice(0, 200).map(o => (
          <TouchableOpacity
            key={o.value}
            style={s.option}
            onPress={() => {
              onChange(o.value);
              setOpen(false);
            }}
          >
            <Text style={[s.optionText, o.value === value && { color: Colors.primary }]}>
              {o.label}
            </Text>
            {o.value === value && <Check size={18} color={Colors.primary} />}
          </TouchableOpacity>
        ))}
        {!shown.length && <Text style={s.hint}>Nothing to choose from.</Text>}
      </Sheet>
    </>
  );
};

export const MultiSelectField = ({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: string[];
  options: Option[];
  onChange: (v: string[]) => void;
}) => (
  <View style={s.field}>
    {!!label && <Text style={s.label}>{label}</Text>}
    <View style={s.chips}>
      {options.map(o => {
        const on = value.includes(o.value);
        return (
          <TouchableOpacity
            key={o.value}
            style={[s.chip, on && s.chipOn]}
            accessibilityState={{ selected: on }}
            onPress={() =>
              onChange(on ? value.filter(v => v !== o.value) : [...value, o.value])
            }
          >
            <Text style={[s.chipText, on && { color: Colors.white }]}>{o.label}</Text>
          </TouchableOpacity>
        );
      })}
      {!options.length && <Text style={s.hint}>Nothing to choose from.</Text>}
    </View>
  </View>
);

export const DateField = ({
  label,
  value,
  onChange,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(new Date());
  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
        end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
      }),
    [month],
  );
  const shown = dayInput(value);
  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };
  return (
    <>
      <FieldBox
        label={label}
        text={shown ? format(new Date(`${shown}T00:00:00`), 'dd MMM yyyy') : ''}
        placeholder="Choose a date"
        icon={<CalendarDays size={16} color={Colors.black} />}
        onPress={() => {
          setMonth(shown ? new Date(`${shown}T00:00:00`) : new Date());
          setOpen(true);
        }}
      />
      <Sheet
        visible={open}
        title={label || 'Date'}
        onClose={() => setOpen(false)}
        footer={
          <View style={s.footRow}>
            <Button label="Clear" variant="outline" style={s.flex} onPress={() => pick('')} />
            <Button label="Today" style={s.flex} onPress={() => pick(isoDay(new Date()))} />
          </View>
        }
      >
        <View style={s.calHead}>
          <TouchableOpacity
            onPress={() => setMonth(m => addMonths(m, -1))}
            hitSlop={12}
            accessibilityLabel="Previous month"
          >
            <ChevronLeft size={22} color={Colors.black} />
          </TouchableOpacity>
          <Text style={s.calTitle}>{format(month, 'MMMM yyyy')}</Text>
          <TouchableOpacity
            onPress={() => setMonth(m => addMonths(m, 1))}
            hitSlop={12}
            accessibilityLabel="Next month"
          >
            <ChevronRight size={22} color={Colors.black} />
          </TouchableOpacity>
        </View>
        <View style={s.calGrid}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <Text key={i} style={[s.calCell, s.calDow]}>
              {d}
            </Text>
          ))}
          {days.map(d => {
            const v = isoDay(d);
            const on = v === shown;
            return (
              <TouchableOpacity
                key={v}
                style={[s.calCell, s.calDay, on && s.calOn]}
                onPress={() => pick(v)}
              >
                <Text
                  style={{
                    color: on
                      ? Colors.white
                      : isSameMonth(d, month)
                      ? Colors.black
                      : Colors.gray400,
                  }}
                >
                  {d.getDate()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Sheet>
    </>
  );
};

export const SwitchRow = ({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) => (
  <View style={s.switchRow}>
    <View style={s.flex}>
      <Text style={s.switchLabel}>{label}</Text>
      {!!hint && <Text style={s.hint}>{hint}</Text>}
    </View>
    <Switch
      value={value}
      onValueChange={onChange}
      trackColor={{ true: Colors.primary, false: Colors.gray300 }}
      accessibilityLabel={label}
    />
  </View>
);

/** Opens the photo library and shrinks the photo, so data URLs stay small. */
export const pickImage = async (
  maxSize = 1200,
): Promise<{ uri: string; dataUrl: string; type: string; name: string } | null> => {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
  const a = r.assets?.[0];
  if (r.canceled || !a) return null;
  try {
    const edit = ImageManipulator.manipulate(a.uri);
    if (Math.max(a.width, a.height) > maxSize)
      edit.resize(a.width >= a.height ? { width: maxSize } : { height: maxSize });
    // PNG keeps the transparent background of logos.
    const png = a.mimeType === 'image/png';
    const out = await (await edit.renderAsync()).saveAsync({
      base64: true,
      compress: 0.8,
      format: png ? SaveFormat.PNG : SaveFormat.JPEG,
    });
    const type = png ? 'image/png' : 'image/jpeg';
    const base = (a.fileName || 'photo').replace(/\.[^.]+$/, '');
    return {
      uri: out.uri,
      type,
      name: `${base}.${png ? 'png' : 'jpg'}`,
      dataUrl: `data:${type};base64,${out.base64}`,
    };
  } catch {
    Alert.alert('Photo', 'That photo could not be read.');
    return null;
  }
};

export const ImageField = ({
  label,
  value,
  onChange,
  maxSize,
}: {
  label?: string;
  value?: string;
  onChange: (v: string) => void;
  maxSize?: number;
}) => (
  <View style={s.field}>
    {!!label && <Text style={s.label}>{label}</Text>}
    <View style={s.imageRow}>
      <TouchableOpacity
        style={s.imageBox}
        accessibilityRole="button"
        accessibilityLabel={`Choose ${label || 'image'}`}
        onPress={async () => {
          const p = await pickImage(maxSize);
          if (p) onChange(p.dataUrl);
        }}
      >
        {value ? (
          <Image source={{ uri: value }} style={s.image} resizeMode="contain" />
        ) : (
          <ImagePlus size={24} color={Colors.gray500} />
        )}
      </TouchableOpacity>
      {!!value && (
        <Button label="Remove" size="sm" variant="outline" onPress={() => onChange('')} />
      )}
    </View>
  </View>
);

// ── Form ──────────────────────────────────────────────────────────────────
export type Field = {
  name: string;
  label: string;
  type?:
    | 'text'
    | 'multiline'
    | 'lines' // one entry per line <-> string[]
    | 'number'
    | 'email'
    | 'phone'
    | 'url'
    | 'password'
    | 'date'
    | 'select'
    | 'multiselect'
    | 'switch'
    | 'image';
  options?: Option[] | ((form: any) => Option[]);
  required?: boolean;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
  imageSize?: number;
  show?: (form: any) => boolean;
};

export const emptyForm = (fields: Field[]) =>
  Object.fromEntries(
    fields.map(f => [
      f.name,
      f.type === 'switch' ? false : f.type === 'multiselect' ? [] : '',
    ]),
  );

/** Item from the server -> values the inputs can hold. */
export const toForm = (fields: Field[], item: any) => {
  const out: any = {};
  for (const f of fields) {
    const v = item?.[f.name];
    out[f.name] =
      f.type === 'switch'
        ? !!v
        : f.type === 'multiselect'
        ? (Array.isArray(v) ? v : []).map(String)
        : f.type === 'lines'
        ? Array.isArray(v)
          ? v.join('\n')
          : v || ''
        : f.type === 'date'
        ? dayInput(v)
        : v === undefined || v === null
        ? ''
        : String(v);
  }
  return out;
};

/** Input values -> what the server stores. */
export const fromForm = (fields: Field[], form: any) => {
  const out: any = {};
  for (const f of fields) {
    if (f.show && !f.show(form)) continue;
    const v = form[f.name];
    out[f.name] =
      f.type === 'number'
        ? Number(v || 0)
        : f.type === 'lines'
        ? String(v || '')
            .split('\n')
            .map(x => x.trim())
            .filter(Boolean)
        : typeof v === 'string' && f.type !== 'password'
        ? v.trim()
        : v;
  }
  return out;
};

export const formProblem = (fields: Field[], form: any): string | null => {
  for (const f of fields) {
    if (f.show && !f.show(form)) continue;
    const v = form[f.name];
    const blank = Array.isArray(v) ? !v.length : !String(v ?? '').trim();
    if (f.required && blank) return `${f.label} is required.`;
    if (blank) continue;
    if (f.type === 'number' && isNaN(Number(v))) return `${f.label} must be a number.`;
    if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(String(v).trim()))
      return `${f.label} is not a valid email.`;
    if (f.type === 'url' && !/^https?:\/\/\S+$/i.test(String(v).trim()))
      return `${f.label} must start with https://`;
  }
  return null;
};

const KEYBOARD: any = {
  number: 'decimal-pad',
  email: 'email-address',
  phone: 'phone-pad',
  url: 'url',
};

export const FormFields = ({
  fields,
  form,
  onChange,
}: {
  fields: Field[];
  form: any;
  onChange: (form: any) => void;
}) => (
  <>
    {fields.map(f => {
      if (f.show && !f.show(form)) return null;
      const set = (v: any) => onChange({ ...form, [f.name]: v });
      const label = f.required ? `${f.label} *` : f.label;
      const options =
        typeof f.options === 'function' ? f.options(form) : f.options || [];
      const multi = f.type === 'multiline' || f.type === 'lines';
      return (
        <View key={f.name}>
          {f.type === 'select' ? (
            <SelectField label={label} value={form[f.name]} options={options} onChange={set} />
          ) : f.type === 'multiselect' ? (
            <MultiSelectField
              label={label}
              value={form[f.name] || []}
              options={options}
              onChange={set}
            />
          ) : f.type === 'date' ? (
            <DateField label={label} value={form[f.name]} onChange={set} />
          ) : f.type === 'switch' ? (
            <SwitchRow label={f.label} value={!!form[f.name]} onChange={set} hint={f.hint} />
          ) : f.type === 'image' ? (
            <ImageField
              label={label}
              value={form[f.name]}
              onChange={set}
              maxSize={f.imageSize}
            />
          ) : (
            <Input
              label={label}
              value={String(form[f.name] ?? '')}
              onChangeText={set}
              placeholder={f.placeholder}
              keyboardType={KEYBOARD[f.type || 'text'] || 'default'}
              secureTextEntry={f.type === 'password'}
              autoCapitalize={
                ['email', 'url', 'password'].includes(f.type || '') ? 'none' : undefined
              }
              maxLength={f.maxLength}
              multiline={multi}
              style={multi ? s.multiline : undefined}
            />
          )}
          {!!f.hint && f.type !== 'switch' && <Text style={s.fieldHint}>{f.hint}</Text>}
        </View>
      );
    })}
  </>
);

export const FormSheet = ({
  visible,
  title,
  fields,
  initial,
  onClose,
  onSubmit,
  submitLabel = 'Save',
}: {
  visible: boolean;
  title: string;
  fields: Field[];
  initial: any;
  onClose: () => void;
  onSubmit: (values: any, form: any) => Promise<any>;
  submitLabel?: string;
}) => {
  const [form, setForm] = useState<any>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wasVisible, setWasVisible] = useState(false);
  // Load the values each time the sheet opens.
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setForm(initial);
      setError('');
    }
  }

  const submit = async () => {
    const problem = formProblem(fields, form);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      await onSubmit(fromForm(fields, form), form);
      onClose();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      visible={visible}
      title={title}
      onClose={onClose}
      footer={
        <>
          {!!error && <Text style={s.formError}>{error}</Text>}
          <Button label={submitLabel} loading={busy} onPress={submit} size="lg" />
        </>
      }
    >
      <FormFields fields={fields} form={form} onChange={setForm} />
    </Sheet>
  );
};

export const BusyOverlay = ({ visible }: { visible: boolean }) =>
  visible ? (
    <View style={s.busy}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  ) : null;

const s = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  headerTitle: { fontSize: 20, color: Colors.black, flexShrink: 1 },
  errorBox: { alignItems: 'center', gap: 10, padding: 32 },
  errorText: { fontSize: 14, color: Colors.foreground, textAlign: 'center' },
  infoRow: { flexDirection: 'row', gap: 12, paddingVertical: 5 },
  infoLabel: { width: 112, fontSize: 12, color: Colors.mutedForeground },
  infoValue: { flex: 1, fontSize: 13, color: Colors.black },
  barTrack: {
    height: 10,
    borderWidth: 1.5,
    borderColor: Colors.black,
    borderRadius: 5,
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  barFill: { height: '100%' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheetBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '90%',
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderColor: Colors.black,
  },
  sheetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
  },
  sheetTitle: { fontSize: 18, color: Colors.black, flex: 1 },
  sheetBody: { padding: 16 },
  sheetFoot: {
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  footRow: { flexDirection: 'row', gap: 10 },
  field: { marginBottom: 12 },
  label: { fontSize: 12, color: Colors.black, marginBottom: 6, letterSpacing: 0.3 },
  fieldBox: {
    ...Box,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  fieldText: { fontSize: 14, color: Colors.black, flex: 1 },
  fieldHint: { fontSize: 12, color: Colors.mutedForeground, marginTop: -6, marginBottom: 12 },
  hint: { fontSize: 12, color: Colors.mutedForeground },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  optionText: { fontSize: 15, color: Colors.black, flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 2,
    borderColor: Colors.black,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipOn: { backgroundColor: Colors.primary },
  chipText: { fontSize: 12, color: Colors.black },
  calHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  calTitle: { fontSize: 16, color: Colors.black },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: { width: `${100 / 7}%` },
  calDow: { textAlign: 'center', fontSize: 12, color: Colors.mutedForeground, paddingBottom: 6 },
  calDay: { height: 42, alignItems: 'center', justifyContent: 'center' },
  calOn: { backgroundColor: Colors.primary, borderRadius: 8 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  switchLabel: { fontSize: 14, color: Colors.black },
  imageRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  imageBox: {
    ...Box,
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  formError: { color: Colors.destructive, fontSize: 13, marginBottom: 10 },
  busy: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
});

// Kept here so screens that show a raw text box share the same look.
export const PlainInput = (props: React.ComponentProps<typeof TextInput>) => (
  <TextInput
    placeholderTextColor={Colors.gray400}
    {...props}
    style={[s.fieldBox, s.fieldText, props.style]}
  />
);
