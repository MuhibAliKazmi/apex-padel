const CDN = 'https://images.pexels.com/photos';

export const IMG = {
  hero: px('31012869', 1920, 1080),
  heroMobile: px('31012869', 1000, 1400),
  game: [
    px('35248256', 1400, 1000),
    px('35248400', 1400, 1000),
    px('35248405', 1400, 1000),
    px('35248389', 1400, 1000),
  ],
  court: px('32474981', 1920, 1000),
  courtThumbs: [
    px('35248256', 480, 360),
    px('35248400', 480, 360),
    px('35248405', 480, 360),
    px('35248389', 480, 360),
  ],
  experience: px('32228946', 1600, 1000),
  booking: px('29439343', 1600, 900),
  courtsLead: px('10926534', 1600, 900),
} as const;

function px(id: string, w: number, h: number): string {
  return `${CDN}/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${w}&h=${h}&fit=crop&q=72`;
}