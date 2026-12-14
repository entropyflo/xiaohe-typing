import { describe, expect, it } from 'vitest';
import { pinyinToXiaohe, textToTokens } from '@/core/xiaohe';

describe('Xiaohe Shuangpin Codec (xiaohe.ts)', () => {
  it('encodes all 12 official zero-initial syllables accurately', () => {
    const cases: [string, string][] = [
      ['a', 'aa'],
      ['e', 'ee'],
      ['o', 'oo'],
      ['ai', 'ai'],
      ['an', 'an'],
      ['ao', 'ao'],
      ['ei', 'ei'],
      ['en', 'en'],
      ['er', 'er'],
      ['ou', 'ou'],
      ['ang', 'ah'],
      ['eng', 'eg'],
    ];

    for (const [py, expected] of cases) {
      const res = pinyinToXiaohe(py);
      expect(res, `Failed for ${py}`).not.toBeNull();
      expect(res?.code).toBe(expected);
      expect(res?.isZeroInitial).toBe(true);
    }
  });

  it('encodes compound initials zh/ch/sh accurately', () => {
    expect(pinyinToXiaohe('zhong')?.code).toBe('vs');
    expect(pinyinToXiaohe('zhui')?.code).toBe('vv');
    expect(pinyinToXiaohe('cheng')?.code).toBe('ig');
    expect(pinyinToXiaohe('chuang')?.code).toBe('il');
    expect(pinyinToXiaohe('shuang')?.code).toBe('ul');
    expect(pinyinToXiaohe('shuo')?.code).toBe('uo');
  });

  it('encodes ü / v family and j/q/x/y special cases accurately', () => {
    expect(pinyinToXiaohe('nv')?.code).toBe('nv');
    expect(pinyinToXiaohe('lv')?.code).toBe('lv');
    expect(pinyinToXiaohe('nü')?.code).toBe('nv');
    expect(pinyinToXiaohe('lüe')?.code).toBe('lt');
    expect(pinyinToXiaohe('nve')?.code).toBe('nt');
    expect(pinyinToXiaohe('ju')?.code).toBe('ju');
    expect(pinyinToXiaohe('qu')?.code).toBe('qu');
    expect(pinyinToXiaohe('xu')?.code).toBe('xu');
    expect(pinyinToXiaohe('yu')?.code).toBe('yu');
    expect(pinyinToXiaohe('jue')?.code).toBe('jt');
    expect(pinyinToXiaohe('que')?.code).toBe('qt');
    expect(pinyinToXiaohe('xue')?.code).toBe('xt');
    expect(pinyinToXiaohe('yue')?.code).toBe('yt');
    expect(pinyinToXiaohe('juan')?.code).toBe('jr');
    expect(pinyinToXiaohe('yuan')?.code).toBe('yr');
    expect(pinyinToXiaohe('jun')?.code).toBe('jy');
    expect(pinyinToXiaohe('yun')?.code).toBe('yy');
  });

  it('encodes all 33 finals accurately', () => {
    const sampleSyllables: [string, string][] = [
      ['ba', 'ba'],
      ['bo', 'bo'],
      ['ge', 'ge'],
      ['bi', 'bi'],
      ['bu', 'bu'],
      ['nv', 'nv'],
      ['qiu', 'qq'],
      ['wei', 'ww'],
      ['ruan', 'rr'],
      ['jue', 'jt'],
      ['yun', 'yy'],
      ['guo', 'go'],
      ['pie', 'pp'],
      ['song', 'ss'],
      ['qiong', 'qs'],
      ['dai', 'dd'],
      ['fen', 'ff'],
      ['geng', 'gg'],
      ['hang', 'hh'],
      ['jian', 'jm'],
      ['kan', 'kj'],
      ['kuai', 'kk'],
      ['xing', 'xk'],
      ['liang', 'll'],
      ['wang', 'wh'],
      ['huang', 'hl'],
      ['zou', 'zz'],
      ['xia', 'xx'],
      ['hua', 'hx'],
      ['cao', 'cc'],
      ['hui', 'hv'],
      ['bin', 'bb'],
      ['niao', 'nn'],
      ['mian', 'mm'],
    ];

    for (const [py, expected] of sampleSyllables) {
      expect(pinyinToXiaohe(py)?.code, `Syllable ${py}`).toBe(expected);
    }
  });

  it('resolves context-aware polyphones and punctuation in textToTokens', () => {
    const bankTokens = textToTokens('银行，行走！');
    expect(bankTokens.map((t) => t.char)).toEqual(['银', '行', '，', '行', '走', '！']);
    // 银(yb) 行(hang -> hh)
    expect(bankTokens[0].xiaohe?.code).toBe('yb');
    expect(bankTokens[1].xiaohe?.code).toBe('hh');
    expect(bankTokens[2].kind).toBe('punctuation');
    expect(bankTokens[2].mappedPunctuationKey).toBe(',');
    // 行(xing -> xk) 走(zz)
    expect(bankTokens[3].xiaohe?.code).toBe('xk');
    expect(bankTokens[4].xiaohe?.code).toBe('zz');

    const musicTokens = textToTokens('音乐快乐');
    // 音(yb) 乐(yue -> yt) 快(kk) 乐(le -> le)
    expect(musicTokens[1].xiaohe?.code).toBe('yt');
    expect(musicTokens[3].xiaohe?.code).toBe('le');
  });
});
