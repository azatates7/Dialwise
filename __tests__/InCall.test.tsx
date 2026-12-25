import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { StyleSheet, Text, TextInput, ToastAndroid, View } from 'react-native';
import { InCallRoot } from '../src/app/InCallRoot';
import type { CallInfo } from '../src/native/CallControl';
import { fallbackRoute, formatTimer, pickCalls, simName, statusKey } from '../src/screens/incall/callState';
import { reminderOptions } from '../src/screens/recents/reminderTimes';
import { updateSettings } from '../src/store/settings';
import NativeCallControl from '../src/specs/NativeCallControl';
import NativeContacts from '../src/specs/NativeContacts';
import NativeFollowUps from '../src/specs/NativeFollowUps';
import { lightColors } from '../src/theme/colors';

const native = jest.mocked(NativeCallControl);
const followUps = jest.mocked(NativeFollowUps);

const call = (over: Partial<CallInfo> = {}): CallInfo => ({
  id: 'call-1',
  number: '+905550000000',
  name: '',
  state: 'active',
  direction: 'incoming',
  connectTime: Date.now(),
  canHold: true,
  canText: true,
  canMerge: false,
  conference: false,
  parentId: '',
  simSlot: 0,
  simLabel: '',
  canSplit: false,
  canDrop: false,
  postDial: '',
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

describe('arayan bilgisi ve yeniden arama', () => {
  let tree: ReactTestRenderer.ReactTestRenderer;
  const render = () =>
    act(async () => {
      tree = ReactTestRenderer.create(<InCallRoot />);
    });
  const shown = () => tree.root.findAllByType(Text).map(n => [n.props.children].flat(3).join(''));
  const note = { id: 1, number: '+905550000000', text: 'Teklifi sor', date: Date.now() };

  beforeEach(() => {
    native.getActiveCalls.mockReturnValue([call({ state: 'ringing', name: 'Ayşe' })]);
    followUps.listNotes.mockResolvedValue([note] as never);
  });
  afterEach(async () => {
    await act(async () => tree.unmount());
    native.isLocked.mockReturnValue(false);
    native.getRedial.mockReturnValue(null);
    native.getActiveCalls.mockReturnValue([]);
    followUps.listNotes.mockResolvedValue([]);
    updateSettings({ noteOnLockScreen: false });
  });

  it('kilit açıkken not görünür', async () => {
    await render();
    expect(shown()).toContain('Note: Teklifi sor');
  });

  it('kilitliyken not yalnızca ayar açıksa görünür', async () => {
    native.isLocked.mockReturnValue(true);
    await render();
    expect(shown()).not.toContain('Note: Teklifi sor');
    await act(async () => tree.unmount());
    updateSettings({ noteOnLockScreen: true });
    await render();
    expect(shown()).toContain('Note: Teklifi sor');
  });

  it('meşgulken geri sayım: vazgeç ve şimdi ara', async () => {
    native.getActiveCalls.mockReturnValue([]);
    native.getRedial.mockReturnValue({
      number: '+905550000000',
      name: 'Ayşe',
      attempt: 2,
      attempts: 3,
      dueAt: Date.now() + 29_500,
    });
    await render();
    expect(shown()).toContain('Calling again in 30 seconds');
    expect(shown()).toContain('Attempt 2 of 3');
    const press = (label: string) =>
      act(async () =>
        tree.root
          .find(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function')
          .props.onPress(),
      );
    await press('Call now');
    expect(native.redialNow).toHaveBeenCalled();
    await press('Cancel');
    expect(native.cancelRedial).toHaveBeenCalled();
  });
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

  // Testler art arda çalışır; kapatma çift dokunma sayılmasın diye saat her testte ilerler.
  const realNow = Date.now;
  let skipped = 0;
  beforeEach(() => {
    jest.clearAllMocks();
    skipped += 10_000;
    jest.spyOn(Date, 'now').mockImplementation(() => realNow() + skipped);
  });
  afterEach(async () => {
    await act(async () => tree.unmount());
    jest.mocked(Date.now).mockRestore();
  });

  describe('gelen arama', () => {
    const touch = ([x, y]: [number, number], time: number, [fromX, fromY]: [number, number] = [0, 0]) => ({
      nativeEvent: { touches: [] },
      touchHistory: {
        numberActiveTouches: 1,
        indexOfSingleActiveTouch: 0,
        mostRecentTimeStamp: time,
        touchBank: [
          {
            touchActive: true,
            currentPageX: x,
            currentPageY: y,
            currentTimeStamp: time,
            previousPageX: fromX,
            previousPageY: fromY,
            previousTimeStamp: time - 10,
            startPageX: 0,
            startPageY: 0,
            startTimeStamp: 0,
          },
        ],
      },
    });
    const knob = (label: string) =>
      tree.root.find(n => n.props.accessibilityLabel === label && typeof n.props.onResponderGrant === 'function').props;
    /** Noktalar sırayla gezilir, sonuncusunda bırakılır. */
    const swipe = (label: string, ...points: [number, number][]) =>
      act(async () => {
        knob(label).onResponderGrant(touch([0, 0], 10));
        let last: [number, number] = [0, 0];
        points.forEach((point, i) => {
          knob(label).onResponderMove(touch(point, 20 + i * 10, last));
          last = point;
        });
        knob(label).onResponderRelease(touch(last, 100, last));
      });

    beforeEach(() => render([call({ state: 'ringing', connectTime: 0 })]));

    it('kaydırarak cevaplanır ve her yöne kaydırarak reddedilir', async () => {
      await swipe('Answer', [90, 0]);
      expect(native.answer).toHaveBeenCalledWith('call-1');
      expect(native.reject).not.toHaveBeenCalled();
      await swipe('Decline', [-60, -60]);
      expect(native.reject).toHaveBeenCalledWith('call-1');
      expect(native.answer).toHaveBeenCalledTimes(1);
    });

    it('dokunmak, az kaydırmak veya geri çekmek bir şey yapmaz', async () => {
      await swipe('Answer');
      await swipe('Answer', [40, 0]);
      await swipe('Decline', [-100, 0], [-20, 0]);
      expect(native.answer).not.toHaveBeenCalled();
      expect(native.reject).not.toHaveBeenCalled();
    });

    it('ekran okuyucuda çift dokunmak yeterlidir', async () => {
      await act(async () => knob('Answer').onAccessibilityAction());
      expect(native.answer).toHaveBeenCalledWith('call-1');
    });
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

  it('çift dokunma, kapanan çağrının yerine gelen bekleyen görüşmeyi bitirmez', async () => {
    const start = Date.now();
    const now = jest.mocked(Date.now);
    now.mockReturnValue(start);
    const held = call({ id: 'call-9', name: 'Veli', state: 'holding' });
    await render([call({ id: 'call-8' }), held]);
    await press('End call');
    await act(async () => tree.unmount());
    await render([held]);
    now.mockReturnValue(start + 300);
    await press('End call');
    expect(native.hangup.mock.calls).toEqual([['call-8']]);
    now.mockReturnValue(start + 1500);
    await press('End call');
    expect(native.hangup).toHaveBeenLastCalledWith('call-9');
  });

  it('görüşmede numara türü, SIM ve kişinin notu görünür', async () => {
    jest.mocked(NativeContacts).findByNumber.mockResolvedValueOnce(1);
    jest.mocked(NativeContacts).getById.mockResolvedValueOnce({
      id: 1,
      name: 'Ali',
      starred: false,
      photo: '',
      numbers: [{ number: '+905550000000', label: 'Mobile' }],
    });
    followUps.listNotes.mockResolvedValueOnce([{ id: 1, text: 'Teklifi sor', date: 0 }]);
    await render([call({ name: 'Ali', simSlot: 2 })]);
    const texts = tree.root.findAllByType(Text).map(n => n.props.children);
    expect(texts).toEqual(expect.arrayContaining(['Mobile · SIM 2', 'Teklifi sor']));
  });

  it('iki arama birleştirilir; operatör izin vermiyorsa düğme kapalıdır', async () => {
    const held = call({ id: 'call-2', name: 'Veli', state: 'holding' });
    await render([call({ canMerge: true }), held]);
    await press('Merge');
    expect(native.merge).toHaveBeenCalledWith('call-1');
    await act(async () => tree.unmount());
    await render([call(), held]);
    expect(button('Merge').props.disabled).toBe(true);
  });

  it('birleştirilmiş görüşme tek arama olarak görünür, kapatınca tümü biter', async () => {
    const texts = () => tree.root.findAllByType(Text).map(n => n.props.children);
    await render([
      call({ name: 'Ali', parentId: 'call-3' }),
      call({ id: 'call-2', name: 'Veli', parentId: 'call-3' }),
      call({ id: 'call-3', number: '', conference: true }),
    ]);
    expect(texts()).toEqual(expect.arrayContaining(['Conference call', 'Ali', 'Veli']));
    // Operatör izin vermiyorsa kişi düğmeleri yoktur.
    expect(texts()).not.toContain('Private');
    expect(button('Add call').props.disabled).toBe(false);
    await press('End call');
    expect(native.hangup).toHaveBeenCalledWith('call-3');
  });

  it('birleştirilmiş görüşmeden bir kişi ayrılır veya çıkarılır; çift dokunma sıradakini çıkarmaz', async () => {
    jest.mocked(Date.now).mockReturnValue(5_000_000_000_000);
    await render([
      call({ name: 'Ali', parentId: 'call-3', canSplit: true, canDrop: true }),
      call({ id: 'call-2', name: 'Veli', parentId: 'call-3', canDrop: true }),
      call({ id: 'call-3', number: '', conference: true }),
    ]);
    await press('Talk privately: Ali');
    expect(native.split).toHaveBeenCalledWith('call-1');
    native.hangup.mockClear();
    await press('Remove from call: Ali');
    await press('Remove from call: Veli');
    expect(native.hangup.mock.calls).toEqual([['call-1']]);
  });

  it('dahili numara sorulur; gönderilir veya vazgeçilir', async () => {
    const tap = (label: string) =>
      act(async () => {
        const text = tree.root.findAllByType(Text).find(n => n.props.children === label);
        let node = text?.parent;
        while (node && typeof node.props.onPress !== 'function') {
          node = node.parent;
        }
        node?.props.onPress();
      });
    await render([call({ postDial: '204' })]);
    expect(tree.root.findAllByType(Text).map(n => n.props.children)).toContain('Send the extension? 204');
    await tap('Send');
    expect(native.continuePostDial).toHaveBeenLastCalledWith('call-1', true);
    await tap('Cancel');
    expect(native.continuePostDial).toHaveBeenLastCalledWith('call-1', false);
  });

  it("çift SIM'de gelen aramanın SIM'i yazar, tek SIM'de yazmaz", async () => {
    const texts = () => tree.root.findAllByType(Text).map(n => n.props.children);
    await render([call({ state: 'ringing', simSlot: 2, simLabel: 'İş hattı' })]);
    expect(texts()).toContain('SIM 2 · İş hattı');
    await act(async () => tree.unmount());
    await render([call({ state: 'ringing' })]);
    expect(texts().filter(x => String(x).startsWith('SIM'))).toEqual([]);
    expect(simName({ simSlot: 1, simLabel: 'SIM1' })).toBe('SIM 1');
  });

  it('arama ekle: tek ve bekletilebilen görüşmede açıktır', async () => {
    await render([call()]);
    await press('Add call');
    expect(native.addCall).toHaveBeenCalledTimes(1);
    for (const calls of [[call({ canHold: false })], [call({ state: 'dialing', connectTime: 0 })]]) {
      await act(async () => tree.unmount());
      await render(calls);
      expect(button('Add call').props.disabled).toBe(true);
    }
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

  it('panelde kayıt alanı yoktur; açık olan düğme yeşildir', async () => {
    native.getAudioState.mockReturnValue({
      muted: false,
      route: 'bluetooth',
      supportedRoutes: ['earpiece', 'bluetooth'],
    });
    await render([call()]);
    expect(tree.root.findAll(n => /record/i.test(n.props.accessibilityLabel ?? ''))).toHaveLength(0);
    const background = (label: string) =>
      button(label)
        .findAllByType(View)
        .map(n => StyleSheet.flatten(n.props.style)?.backgroundColor)
        .filter(Boolean);
    expect(background('Bluetooth')).toContain(lightColors.callGreen);
    expect(background('Speaker')).not.toContain(lightColors.callGreen);
    native.getAudioState.mockReturnValue({ muted: false, route: 'earpiece', supportedRoutes: ['earpiece', 'speaker'] });
  });

  it('Bluetooth düğmesi cihaz yokken de durur; otomatik kapatma açıksa ve cihaz yoksa gizlenir', async () => {
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    native.setAudioRoute.mockClear();
    await render([call()]);
    await press('Bluetooth');
    expect(toast).toHaveBeenCalledWith('No Bluetooth device connected', ToastAndroid.SHORT);
    expect(native.setAudioRoute).not.toHaveBeenCalled();
    await act(async () => updateSettings({ avoidBluetooth: true }));
    expect(tree.root.findAllByProps({ accessibilityLabel: 'Bluetooth' })).toHaveLength(0);
    await act(async () => updateSettings({ avoidBluetooth: false }));
  });

  it('SIM seçimi bekleyen aramada seçilen SIM iletilir', async () => {
    native.getPhoneAccounts.mockResolvedValueOnce([{ id: 'sim-2', label: 'SIM 2' }]);
    await render([call({ state: 'select_account', direction: 'outgoing', connectTime: 0 })]);
    const sim = tree.root.findAll(n => n.props.accessibilityRole === 'button' && n.props.onPress)[0];
    await act(async () => sim.props.onPress());
    expect(native.selectPhoneAccount).toHaveBeenCalledWith('call-1', 'sim-2');
  });

  const has = (label: string) =>
    tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').length > 0;
  const type = (text: string) => act(async () => tree.root.findByType(TextInput).props.onChangeText(text));

  describe('ikinci arama', () => {
    const active = call({ name: 'Ali' });
    const second = call({ id: 'call-2', name: 'Veli', state: 'ringing', connectTime: 0 });

    it('beklet, sonlandır ve reddet ayrı komutlardır', async () => {
      await render([active, second]);
      await press('Hold and answer');
      expect(native.answer).toHaveBeenCalledWith('call-2');
      await press('End and answer');
      expect(native.endAndAnswer).toHaveBeenCalledWith('call-2');
      await press('Decline');
      expect(native.reject).toHaveBeenCalledWith('call-2');
      expect(native.hangup).not.toHaveBeenCalled();
    });

    it('görüşme bekletilemiyorsa veya zaten bekleyen varsa beklet sunulmaz', async () => {
      await render([{ ...active, canHold: false }, second]);
      expect(has('Hold and answer')).toBe(false);
      expect(has('End and answer')).toBe(true);
      await act(async () => tree.unmount());
      await render([active, call({ id: 'call-3', state: 'holding' }), second]);
      expect(has('Hold and answer')).toBe(false);
      expect(has('End and answer')).toBe(true);
    });

    it('tek arama zaten beklemedeyse yalnızca cevapla ve reddet vardır', async () => {
      await render([{ ...active, state: 'holding' }, second]);
      expect(has('Answer')).toBe(true);
      expect(has('End and answer')).toBe(false);
    });

    it('bekleyen aramaya geçilir', async () => {
      await render([active, call({ id: 'call-2', name: 'Veli', state: 'holding' })]);
      await press('Switch, Veli');
      expect(native.hold).toHaveBeenCalledWith('call-2', false);
    });
  });

  describe('mesajla reddet', () => {
    const ringing = call({ state: 'ringing', connectTime: 0 });
    afterEach(async () => act(async () => updateSettings({ rejectMessages: null })));

    it('hazır veya kendi mesajıyla reddeder', async () => {
      await render([ringing]);
      await press('Send message');
      expect(native.rejectWithMessage).not.toHaveBeenCalled();
      await press(
        "I'm in a meeting and can't pick up. If it's urgent, can you text me? I can call back when I'm free.",
      );
      expect(native.rejectWithMessage).toHaveBeenCalledWith(
        'call-1',
        "I'm in a meeting and can't pick up. If it's urgent, can you text me? I can call back when I'm free.",
      );
      await type('  Later  ');
      await press('Send');
      expect(native.rejectWithMessage).toHaveBeenLastCalledWith('call-1', 'Later');
    });

    it("Ayarlar'daki mesajları gösterir", async () => {
      updateSettings({ rejectMessages: ['Busy'] });
      await render([ringing]);
      await press('Send message');
      expect(has('Busy')).toBe(true);
      expect(
        has("I'm in a meeting and can't pick up. If it's urgent, can you text me? I can call back when I'm free."),
      ).toBe(false);
    });

    it('SMS gönderilemeyen aramada sunulmaz', async () => {
      await render([{ ...ringing, canText: false }]);
      expect(has('Send message')).toBe(false);
    });
  });
});

it('hazır hatırlatma saatleri', () => {
  const labels = (d: Date) => reminderOptions(d).map(o => o.label);
  expect(labels(new Date(2026, 11, 23, 14, 0))).toEqual(['followUp.hour', 'followUp.evening', 'followUp.morning']);
  expect(labels(new Date(2026, 11, 23, 18, 30))).toEqual(['followUp.hour', 'followUp.morning']);
  // Ay ve yıl sonunda da ertesi güne geçer.
  const options = reminderOptions(new Date(2026, 11, 31, 22, 0));
  expect(new Date(options[1].at)).toEqual(new Date(2027, 0, 1, 9, 0));
});
