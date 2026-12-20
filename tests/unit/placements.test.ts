import {test,expect} from 'vitest';
import {placement} from '../../scripts/placements.ts';

test('editor, legal pages and individual words stay clear of advertising',()=>{
  for(const path of ['/','/privacy','/licenses','/words/kubernetes/']) expect(placement(path,'en','Ad')).toBe('');
});
test('different units, defaulting to sponsorship links before approval',()=>{
  const ids=new Set<string>();
  for(const path of ['/guides/ai-pronunciation/','/words/','/words/topic/ai/']){
    const html=placement(path,'zh','广告');
    expect(html).toContain('sp.license');
    if(!process.env.ADSENSE_APPROVED)expect(html).not.toContain('googlesyndication.com');
    ids.add(html.match(/data-unit="(\d+)"/)![1]);
  }
  expect(ids.size).toBe(3);
});
