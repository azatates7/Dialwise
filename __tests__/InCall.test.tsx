import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AppState, StyleSheet, Text, TextInput, View } from 'react-native';
import { InCallRoot } from '../src/app/InCallRoot';
import type { CallInfo } from '../src/native/CallControl';
import { fallbackRoute, formatTimer, pickCalls, statusKey } from '../src/screens/incall/callState';
import { reminderOptions } from '../src/screens/incall/reminderTimes';
import { updateSettings } from '../src/store/settings';
import NativeCallControl from '../src/specs/NativeCallControl';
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

  /** Kapatma düğmesini yolun verilen oranı kadar kaydırıp bırakır. */
  const slide = async (ratio: number) => {
    const track = tree.root.find(n => typeof n.type === 'string' && n.props.accessibilityLabel === 'End call');
    await act(async () => track.props.onLayout({ nativeEvent: { layout: { width: 372 } } }));
    const knob = tree.root.find(n => typeof n.type === 'string' && n.props.testID === 'slide-knob');
    const event = (x: number, time: number) => ({
      nativeEvent: { touches: [], changedTouches: [] },
      touchHistory: {
        numberActiveTouches: 1,
        indexOfSingleActiveTouch: 0,
        mostRecentTimeStamp: time,
        touchBank: [
          {
            touchActive: true,
            startPageX: 0,
            startPageY: 0,
            startTimeStamp: 1,
            currentPageX: x,
            currentPageY: 0,
            currentTimeStamp: time,
            previousPageX: 0,
            previousPageY: 0,
            previousTimeStamp: 1,
          },
        ],
      },
    });
    await act(async () => {
      expect(knob.props.onStartShouldSetResponder(event(0, 1))).toBe(true);
      knob.props.onResponderGrant(event(0, 2));
      knob.props.onResponderMove(event(ratio * 300, 40));
      knob.props.onResponderRelease(event(ratio * 300, 60));
    });
  };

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
    await slide(1);
    expect(native.hangup).toHaveBeenCalledWith('call-1');
  });

  it('görüşme ancak sonuna kadar kaydırınca biter; ekran okuyucuda çift dokunma yeter', async () => {
    await render([call()]);
    await slide(0);
    await slide(0.6);
    expect(native.hangup).not.toHaveBeenCalled();
    await slide(0.9);
    expect(native.hangup).toHaveBeenCalledTimes(1);
    const slider = tree.root.find(n => typeof n.type === 'string' && n.props.accessibilityLabel === 'End call');
    await act(async () => slider.props.onAccessibilityAction({ nativeEvent: { actionName: 'activate' } }));
    expect(native.hangup).toHaveBeenCalledTimes(2);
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
    expect(texts()).toEqual(expect.arrayContaining(['Conference call', 'Ali, Veli']));
    expect(button('Add call').props.disabled).toBe(false);
    await slide(1);
    expect(native.hangup).toHaveBeenCalledWith('call-3');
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
    await slide(1);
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
    expect(background('Speaker')).toEqual([]);
    native.getAudioState.mockReturnValue({ muted: false, route: 'earpiece', supportedRoutes: ['earpiece', 'speaker'] });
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
      await press("I'm in a meeting.");
      expect(native.rejectWithMessage).toHaveBeenCalledWith('call-1', "I'm in a meeting.");
      await type('  Later  ');
      await press('Send');
      expect(native.rejectWithMessage).toHaveBeenLastCalledWith('call-1', 'Later');
    });

    it("Ayarlar'daki mesajları gösterir", async () => {
      updateSettings({ rejectMessages: ['Busy'] });
      await render([ringing]);
      await press('Send message');
      expect(has('Busy')).toBe(true);
      expect(has("I'm in a meeting.")).toBe(false);
    });

    it('SMS gönderilemeyen aramada sunulmaz', async () => {
      await render([{ ...ringing, canText: false }]);
      expect(has('Send message')).toBe(false);
    });
  });

  describe('arama sonu', () => {
    const summary = { number: '+905550000000', name: 'Ali', duration: 192 };
    beforeEach(() => native.getCallSummary.mockReturnValue(summary));
    afterEach(() => {
      native.getCallSummary.mockReturnValue(null);
      jest.useRealTimers();
    });

    it('not ve hatırlatma kaydedilince kapanır', async () => {
      await render([]);
      expect(button('Save').props.disabled).toBe(true);
      await type(' Teklifi gönder ');
      const before = Date.now();
      await press('In 1 hour');
      await press('Save');
      const [number, note, at] = followUps.save.mock.calls[0];
      expect([number, note]).toEqual(['+905550000000', 'Teklifi gönder']);
      expect(Math.abs(at - before - 3600_000)).toBeLessThan(5000);
      expect(native.closeCallSummary).toHaveBeenCalledTimes(1);
    });

    it('kayıt başarısızsa ekran açık kalır', async () => {
      followUps.save.mockRejectedValueOnce(new Error('disk'));
      await render([]);
      await type('Not');
      await press('Save');
      expect(native.closeCallSummary).not.toHaveBeenCalled();
      expect(tree.root.findByType(TextInput).props.value).toBe('Not');
    });

    it('dokunulmazsa 8 saniyede kapanır, yazmaya başlanınca kapanmaz', async () => {
      jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick', 'queueMicrotask', 'performance'] });
      await render([]);
      await act(async () => jest.advanceTimersByTime(8100));
      expect(native.closeCallSummary).toHaveBeenCalledTimes(1);
      await act(async () => tree.unmount());
      await render([]);
      await type('N');
      await act(async () => jest.advanceTimersByTime(20000));
      expect(native.closeCallSummary).toHaveBeenCalledTimes(1);
    });

    it('ekrandan çıkılınca yazılan not kaydedilir', async () => {
      const spy = jest.spyOn(AppState, 'addEventListener');
      await render([]);
      await type('Yarım not');
      const handler = spy.mock.calls[spy.mock.calls.length - 1][1];
      await act(async () => handler('background'));
      expect(followUps.save).toHaveBeenCalledWith('+905550000000', 'Yarım not', 0);
    });

    it('yeni arama varken görünmez', async () => {
      await render([call({ state: 'ringing' })]);
      expect(has('Save')).toBe(false);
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
