import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Alert, PermissionsAndroid } from 'react-native';
import { InCallRoot } from '../src/app/InCallRoot';
import type { CallInfo } from '../src/native/CallControl';
import { fallbackRoute, formatTimer, pickCalls, statusKey } from '../src/screens/incall/callState';
import NativeCallControl from '../src/specs/NativeCallControl';
import NativeRecordings from '../src/specs/NativeRecordings';

const native = jest.mocked(NativeCallControl);
const recordings = jest.mocked(NativeRecordings);

const call = (over: Partial<CallInfo> = {}): CallInfo => ({
  id: 'call-1',
  number: '+905550000000',
  name: '',
  state: 'active',
  direction: 'incoming',
  connectTime: Date.now(),
  canHold: true,
  ...over,
});

describe('çağrı seçimi', () => {
  it('çalan arama, aktif aramanın önüne geçer', () => {
    const active = call();
    const ringing = call({ id: 'call-2', state: 'ringing' });
    expect(pickCalls([active, ringing])).toEqual({ primary: ringing, other: active });
  });

  it('biten çağrı, bekleyen çağrının önüne geçmez ve "diğer arama" sayılmaz', () => {
    const ended = call({ state: 'disconnected' });
    const held = call({ id: 'call-2', state: 'holding' });
    expect(pickCalls([ended, held])).toEqual({ primary: held, other: undefined });
  });

  it('çağrı yoksa boş döner', () => {
    expect(pickCalls([])).toEqual({ primary: undefined, other: undefined });
  });
});

it('durum metni: aktif aramada sayaç, diğerlerinde metin', () => {
  expect(statusKey(call())).toBeNull();
  expect(statusKey(call({ state: 'dialing' }))).toBe('incall.dialing');
  expect(statusKey(call({ state: 'holding' }))).toBe('incall.onHold');
});

it('sayaç biçimi', () => {
  expect(formatTimer(192.9)).toBe('03:12');
  expect(formatTimer(3725)).toBe('1:02:05');
  expect(formatTimer(-3)).toBe('00:00');
});

it('hoparlör kapanınca kablolu kulaklığa, yoksa ahizeye dönülür', () => {
  expect(fallbackRoute(['speaker', 'wired'])).toBe('wired');
  expect(fallbackRoute(['speaker', 'earpiece'])).toBe('earpiece');
});

describe('InCall ekranı', () => {
  let tree: ReactTestRenderer.ReactTestRenderer;

  const render = async (calls: CallInfo[]) => {
    native.getActiveCalls.mockReturnValue(calls);
    await act(async () => {
      tree = ReactTestRenderer.create(<InCallRoot />);
    });
  };
  const button = (label: string) =>
    tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  const press = (label: string) => act(async () => button(label).props.onPress());

  beforeEach(() => jest.clearAllMocks());
  afterEach(async () => act(async () => tree.unmount()));

  it('gelen arama cevaplanır ve reddedilir', async () => {
    await render([call({ state: 'ringing', connectTime: 0 })]);
    await press('Answer');
    expect(native.answer).toHaveBeenCalledWith('call-1');
    await press('Decline');
    expect(native.reject).toHaveBeenCalledWith('call-1');
  });

  it('aktif aramada ses, bekletme ve kapatma komutları gider', async () => {
    await render([call()]);
    await press('Mute');
    expect(native.setMuted).toHaveBeenCalledWith(true);
    await press('Speaker');
    expect(native.setAudioRoute).toHaveBeenCalledWith('speaker');
    await press('Hold');
    expect(native.hold).toHaveBeenCalledWith('call-1', true);
    await press('End call');
    expect(native.hangup).toHaveBeenCalledWith('call-1');
  });

  it('tuş takımı açılınca ton gönderilir, ızgara gizlenir, kapatma butonu kalır', async () => {
    await render([call()]);
    await press('Keypad');
    const five = tree.root.find(n => n.props.accessibilityLabel === '5' && typeof n.props.onPressIn === 'function');
    await act(async () => five.props.onPressIn());
    expect(native.playDtmf).toHaveBeenCalledWith('call-1', '5');
    await act(async () => five.props.onPressOut());
    expect(native.stopDtmf).toHaveBeenCalledWith('call-1');
    expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Mute')).toHaveLength(0);
    await press('End call');
    expect(native.hangup).toHaveBeenCalledWith('call-1');
    await press('Hide');
    expect(button('Mute')).toBeTruthy();
  });

  it('kayıt, açıklama kabul edilip mikrofon izni verilince başlar', async () => {
    const answers = ['cancel', undefined];
    jest.spyOn(Alert, 'alert').mockImplementation((_title, _body, buttons) => {
      const style = answers.shift();
      buttons?.find(b => b.style === style)?.onPress?.();
    });
    const granted = jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    const { DENIED } = PermissionsAndroid.RESULTS;
    const request = jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({
      'android.permission.RECORD_AUDIO': DENIED,
    } as Awaited<ReturnType<typeof PermissionsAndroid.requestMultiple>>);
    await render([call()]);
    // Açıklama reddedilince sistem izni hiç sorulmaz.
    await press('Record');
    expect(request).not.toHaveBeenCalled();
    // Açıklama kabul edilir ama sistem izni reddedilir.
    await press('Record');
    expect(request).toHaveBeenCalledTimes(1);
    expect(recordings.startManual).not.toHaveBeenCalled();
    granted.mockResolvedValue(true);
    await press('Record');
    expect(recordings.startManual).toHaveBeenCalledWith('call-1');
  });

  it('kayıt sürerken gösterge görünür ve buton kaydı durdurur', async () => {
    recordings.getRecordingCallId.mockReturnValue('call-1');
    await render([call()]);
    expect(tree.root.findAll(n => n.props.accessibilityLabel === 'Recording').length).toBeGreaterThan(0);
    await press('Record');
    expect(recordings.stopManual).toHaveBeenCalledWith('call-1');
    recordings.getRecordingCallId.mockReturnValue(null);
  });

  it('başka arama kaydedilirken ve bağlanmadan önce kayıt butonu kapalıdır', async () => {
    await render([call({ state: 'dialing', connectTime: 0 })]);
    expect(button('Record').props.disabled).toBe(true);
    await act(async () => tree.unmount());
    recordings.getRecordingCallId.mockReturnValue('call-9');
    await render([call()]);
    expect(button('Record').props.disabled).toBe(true);
    recordings.getRecordingCallId.mockReturnValue(null);
  });

  it('SIM seçimi bekleyen aramada seçilen SIM iletilir', async () => {
    native.getPhoneAccounts.mockResolvedValueOnce([{ id: 'sim-2', label: 'SIM 2' }]);
    await render([call({ state: 'select_account', direction: 'outgoing', connectTime: 0 })]);
    const sim = tree.root.findAll(n => n.props.accessibilityRole === 'button' && n.props.onPress)[0];
    await act(async () => sim.props.onPress());
    expect(native.selectPhoneAccount).toHaveBeenCalledWith('call-1', 'sim-2');
  });
});
