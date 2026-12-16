/** Map a Google News outlet display name to a registry id (best effort). */
export function mapSourceNameToId(sourceName: string | undefined): string {
  const name = (sourceName ?? '').toLowerCase();
  if (!name) return 'google-news';
  if (name.includes('detik')) return 'detik-food';
  if (name.includes('kompas.com') || name.includes('kompas food')) return 'kompas-food';
  if (name.includes('cnn indonesia')) return 'cnn-indonesia';
  if (name.includes('idn times')) return 'idn-times';
  if (name.includes('popbela')) return 'popbela';
  if (name.includes('pergikuliner')) return 'pergikuliner';
  if (name.includes('travelingyuk')) return 'travelingyuk';
  if (name.includes('tribun jabar') || name.includes('tribunnews')) return 'tribun-jabar';
  if (name.includes('ayobandung') || name.includes('ayo bandung')) return 'ayobandung';
  if (name.includes('hipwee')) return 'hipwee';
  if (name.includes('brilio')) return 'brilio-food';
  if (name.includes('good news from indonesia')) return 'gnfi';
  if (name.includes('databoks')) return 'databoks';
  if (name.includes('katadata')) return 'katadata';
  if (name.includes('kontan')) return 'kontan';
  if (name.includes('bisnis.com')) return 'bisnis';
  if (name.includes('marketeers')) return 'marketeers';
  if (name === 'swa' || name.includes('swa.co.id')) return 'swa';
  if (name.includes('cnbc indonesia')) return 'cnbc-indonesia';
  if (name.includes('tempo')) return 'tempo';
  return 'google-news';
}
