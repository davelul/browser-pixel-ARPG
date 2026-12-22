/**
 * The logo: carved, gilded letters with slime creeping over them and a flame where the i should have its dot.
 * The outlines come from the typefaces Grenze Gotisch and Almendra (SIL Open Font License) and are drawn as
 * shapes at whatever size the screen asks for, so nothing has to load before the title shows.
 */
import { vnoise } from '../engine/util';

/** All measures below are in the logo's own units, about a third of a pixel on a large screen. */
const BIG = {
    w: 262,
    h: 54,
    d: 'M0 42.4L0 42.4L0.5 30.8L4.7 30.8L6 37Q7.2 37.4 8.6 37.8Q10 38.1 11.4 38.5Q12.8 38.8 13.9 39Q15 39.1 15.4 39.1L15.4 39.1Q16 39.1 16.9 38.7Q17.8 38.3 18.8 37.7Q19.8 37 20.5 36.3Q21.2 35.6 21.3 35.1L21.3 35.1Q21.4 34.5 21.5 33.7Q21.5 32.8 21.5 32Q21.5 31.1 21.4 30.4Q21.3 29.7 21.1 29.5L21.1 29.5Q20.7 28.9 19 27.9Q17.4 26.9 15.3 25.7Q13.2 24.5 11.1 23.3Q9.1 22.1 7.6 21Q6.1 20 5.8 19.3L5.8 19.3Q5.6 18.6 5.5 17.5Q5.3 16.4 5.3 15.1Q5.2 13.8 5.2 12.6L5.2 12.6Q4.1 13.5 3.6 14.2Q3.1 14.8 3 15.4Q2.8 16 2.8 17L2.8 17Q2.8 18.5 3 19.4Q3.1 20.3 3.5 21L3.5 21Q4 21.8 5 22.6Q6.1 23.3 7.8 24.4L7.8 24.4Q9.4 25.4 11.1 26.4Q12.9 27.5 14.5 28.5Q16.1 29.4 17.3 30.2Q18.4 31 18.7 31.5L18.7 31.5Q19 32 19 32.9Q18.9 33.8 18.8 34.4L18.8 34.4Q18.5 34.9 17.6 35.5Q16.7 36.2 15.8 36.5L15.8 36.5Q16 35.9 16 35.2Q16 34.4 16 33.9Q16 33.3 15.7 33L15.7 33Q15.3 32.5 13.8 31.5Q12.3 30.5 10.4 29.3Q8.4 28.2 6.4 27Q4.3 25.8 2.8 24.7Q1.4 23.5 0.9 22.6L0.9 22.6Q0.6 22 0.4 20.9Q0.2 19.8 0.2 18.6Q0.1 17.3 0.2 16.2Q0.2 15.1 0.4 14.3L0.4 14.3Q0.8 13.2 2 11.9Q3.2 10.6 4.8 9.3Q6.4 8 8 6.9Q9.7 5.8 11.2 5.2Q12.6 4.5 13.6 4.5L13.6 4.5Q13.9 4.5 15.2 4.6Q16.4 4.6 18 4.8Q19.7 4.9 21.5 5.1Q23.2 5.2 24.8 5.5Q26.4 5.7 27.4 5.9L27.4 5.9L26.9 16.8L22.9 16.8L21.6 10.2Q20.7 9.8 19.4 9.4Q18 9 16.7 8.7Q15.4 8.5 14.5 8.5L14.5 8.5Q14.2 8.5 13.9 8.5Q13.6 8.6 13.4 8.7Q13.2 8.8 13.1 8.9L13.1 8.9Q12.8 9.4 12.7 10.2Q12.6 11 12.6 12Q12.6 12.9 12.8 13.7Q12.9 14.5 13.1 14.9L13.1 14.9Q13.5 15.4 14.9 16.2Q16.2 17 18 18Q19.9 19 21.8 20.1Q23.7 21.2 25.4 22.3Q27 23.4 28 24.4L28 24.4Q28.1 25.1 28.2 26.3Q28.3 27.5 28.3 29Q28.4 30.5 28.3 32Q28.3 33.5 28.1 34.6L28.1 34.6Q27.6 36.2 26 37.7Q24.5 39.3 22.5 40.5Q20.5 41.8 18.7 42.6Q16.9 43.4 16 43.4L16 43.4Q14.7 43.4 12.6 43.3Q10.6 43.2 8.2 43Q5.8 42.9 3.7 42.7Q1.5 42.5 0 42.4M36.1 43.4L36.1 43.4Q35.9 43.4 35.3 42.9Q34.7 42.4 34.1 41.8Q33.6 41.2 33.6 41L33.6 41L33.6 7.6L31.2 6.7L31.2 3.5L31.9 3.3Q32.6 3.2 33.7 3Q34.8 2.8 36 2.7Q37.1 2.5 38 2.4Q38.8 2.3 39.1 2.3L39.1 2.3Q39.3 2.3 39.8 2.8Q40.3 3.3 40.8 3.8Q41.3 4.4 41.3 4.6L41.3 4.6L41.3 38L43.5 38.9L43.5 42.2L42.5 42.3Q41.5 42.5 40.1 42.7Q38.7 43 37.5 43.2Q36.3 43.4 36.1 43.4M51.3 43.4L51.3 43.4Q51 43.4 50.4 42.9Q49.7 42.3 49.1 41.7Q48.6 41.1 48.6 40.9L48.6 40.9L48.6 19.1L46.2 18.4L46.2 15.1L47.3 14.9Q48.3 14.7 49.7 14.5Q51.2 14.3 52.4 14.1Q53.6 13.9 53.8 13.9Q54.1 13.9 54.6 14.4Q55.2 14.9 55.7 15.6Q56.2 16.2 56.2 16.4L56.2 16.4L56.2 38.1L58.5 38.9L58.5 42.2L57.6 42.3Q56.6 42.5 55.2 42.7Q53.8 43 52.7 43.2Q51.6 43.4 51.3 43.4M66.1 43.4L66.1 43.4Q65.9 43.4 65.3 42.9Q64.6 42.4 64.1 41.8Q63.6 41.2 63.6 41L63.6 41L63.6 19.3L61.3 18.4L61.3 15.2L62.3 14.9Q63.3 14.7 64.8 14.5Q66.2 14.3 67.4 14.1Q68.6 13.9 68.9 13.9L68.9 13.9Q69 13.9 69.6 14.4Q70.1 14.9 70.5 15.5Q71 16.1 71 16.3L71 16.3L71 18.1Q71.6 17.5 72.5 16.8Q73.3 16.1 74.1 15.4Q74.9 14.7 75.4 14.3Q76 13.9 76.2 13.9L76.2 13.9Q79.1 13.9 81.2 14.8Q83.3 15.8 84.3 18.1L84.3 18.1Q85 17.5 85.7 16.8Q86.5 16.1 87.2 15.4Q88 14.7 88.5 14.3Q89 13.9 89.2 13.9L89.2 13.9Q92.3 13.9 94.5 14.8Q96.7 15.7 97.8 17.8Q98.9 19.9 98.9 23.6L98.9 23.6L98.9 38L101.3 38.9L101.3 42.2L100.3 42.3Q99.2 42.5 97.8 42.8Q96.4 43 95.2 43.2Q94.1 43.4 93.8 43.4Q93.6 43.4 93 42.9Q92.4 42.4 91.8 41.8Q91.2 41.2 91.2 41L91.2 41L91.2 23.7Q91.2 22.3 90.9 21.5Q90.6 20.7 90.2 20.3Q89.7 19.9 89.2 19.9Q88.8 19.8 88.5 19.8L88.5 19.8Q88.4 19.8 87.9 20Q87.5 20.2 86.9 20.6Q86.4 20.9 85.9 21.2Q85.4 21.5 85.1 21.6L85.1 21.6L85.1 38L87.3 38.9L87.3 42.2L86.2 42.3Q85.2 42.5 83.9 42.8Q82.5 43 81.4 43.2Q80.3 43.4 80 43.4Q79.8 43.4 79.2 42.9Q78.5 42.4 78 41.8Q77.4 41.2 77.4 41L77.4 41L77.4 23.7Q77.4 21.8 76.9 21Q76.4 20.2 75.8 20Q75.1 19.8 74.8 19.8L74.8 19.8Q74.7 19.8 74.2 20Q73.7 20.2 73.1 20.6Q72.5 20.9 72 21.2Q71.5 21.5 71.3 21.6L71.3 21.6L71.3 38L73.4 38.9L73.4 42.2L72.4 42.3Q71.4 42.5 70 42.8Q68.7 43 67.5 43.2Q66.4 43.4 66.1 43.4M116.4 43.4L116.4 43.4Q115.7 43.4 114.2 43.3Q112.7 43.3 110.8 43.1Q109 43 107.2 42.9Q105.4 42.7 104.2 42.6L104.2 42.6L104.4 32.8L108.2 32.8L109.5 37.6Q110.4 37.9 111.6 38.3Q112.8 38.6 113.9 38.8Q115 39 115.6 39L115.6 39Q115.9 39 116.2 38.6Q116.5 38.2 116.7 37.6Q116.9 37 116.9 36.4L116.9 36.4Q116.9 35.4 116.2 34.7Q115.6 33.9 114.3 33.1Q113 32.3 111 31.2L111 31.2Q108.4 29.7 106.9 28.4Q105.5 27.2 104.9 25.8Q104.4 24.4 104.4 22.7L104.4 22.7Q104.4 21.9 104.5 21.1Q104.5 20.2 104.8 19.6L104.8 19.6Q105.3 18.8 106.3 17.8Q107.3 16.8 108.4 16Q109.5 15.1 110.4 14.5Q111.4 13.9 111.9 13.9L111.9 13.9Q112.7 13.9 114.1 13.9Q115.6 14 117.2 14.1Q118.9 14.1 120.4 14.2Q121.9 14.3 122.9 14.4L122.9 14.4L122.7 22.8L118.4 22.8L118 19.4Q117.8 19.3 116.9 19.1Q116 18.9 115 18.8Q114 18.6 113.1 18.5Q112.2 18.3 111.9 18.3L111.9 18.3Q111.6 18.3 111.4 18.6Q111.2 18.8 111.1 19.2Q111 19.6 111 20.2L111 20.2Q111 21.2 111.8 22.1Q112.5 23 113.6 23.6Q114.7 24.3 115.6 24.8L115.6 24.8Q116.8 25.5 118.3 26.5Q119.8 27.4 121.1 28.4Q122.5 29.4 123.4 30.7Q124.2 31.9 124.2 33.3L124.2 33.3Q124.2 34.1 124.1 35.1Q124.1 36 123.8 36.8L123.8 36.8Q123.3 37.6 122.4 38.7Q121.5 39.9 120.4 40.9Q119.3 42 118.2 42.7Q117.2 43.4 116.4 43.4M146.4 43.4L146.4 43.4Q146.3 43.4 145.7 43Q145.1 42.6 144.5 42.2Q144 41.8 143.8 41.5L143.8 41.5L138.5 32.1L138.5 29.3Q140 28.8 141.2 28Q142.5 27.3 143.1 26.2Q143.8 25.1 143.8 23.8L143.8 23.8Q143.8 22.7 143.5 22.1Q143.1 21.5 142.6 21.2Q142 20.9 141.4 20.9L141.4 20.9Q141.2 20.9 140.4 21.4Q139.6 21.9 138.4 22.7L138.4 22.7Q137.4 23.3 136.3 24.1L136.3 24.1L136.2 38L138.4 38.9L138.4 42.2Q136.7 42.5 135.2 42.7Q133.6 43 132.5 43.2Q131.4 43.4 131.1 43.4L131.1 43.4Q130.9 43.4 130.3 42.9Q129.6 42.4 129.1 41.8Q128.6 41.2 128.6 41L128.6 41L128.6 7.6L126.2 6.7L126.2 3.5Q127.1 3.3 128.3 3.1Q129.5 2.9 130.7 2.7Q131.9 2.5 132.9 2.4Q133.8 2.3 134.1 2.3L134.1 2.3Q134.3 2.3 134.8 2.8Q135.3 3.3 135.7 3.8Q136.2 4.4 136.2 4.6L136.2 4.6L135.8 20.1L136.3 20.1Q137.2 19 138.1 18Q139.1 16.9 139.9 16Q140.7 15.1 141.3 14.5Q141.9 13.9 142.1 13.9L142.1 13.9Q146.8 13.9 149 16Q151.1 18.1 151.1 22L151.1 22Q151.1 23.9 150.3 25.6Q149.5 27.3 148.2 28.5Q147 29.7 145.7 30.5L145.7 30.5L150.6 38L153.1 38.9L153.1 42.2Q152.4 42.3 151.4 42.5Q150.4 42.7 149.3 42.9Q148.2 43.1 147.4 43.3Q146.6 43.4 146.4 43.4M168.7 43.4L168.7 43.4Q162.2 43.4 158.7 40.1Q155.2 36.9 155.2 29.9L155.2 29.9Q155.2 27.2 155.7 24.6Q156.1 21.9 156.7 20.6L156.7 20.6Q157.2 19.9 158.7 18.8Q160.1 17.7 161.7 16.5Q163.4 15.4 164.9 14.7Q166.3 13.9 167 13.9L167 13.9Q173.5 13.9 176.9 17.3Q180.2 20.8 180.2 27.2L180.2 27.2Q180.2 30.2 179.8 32.8Q179.3 35.4 178.8 36.9L178.8 36.9Q178.2 37.6 176.8 38.7Q175.5 39.7 173.8 40.8Q172.1 41.9 170.7 42.6Q169.3 43.4 168.7 43.4M168.8 39.1L168.8 39.1Q169 39.1 169.6 38.8Q170.2 38.5 170.7 38.2L170.7 38.2L171.2 38Q171.5 36.5 171.7 34.2Q172 31.8 172 28.1L172 28.1Q172 25.4 171.5 23.1Q170.9 20.9 169.8 19.6Q168.6 18.2 166.7 18.2L166.7 18.2Q166.3 18.2 165.8 18.2Q165.4 18.3 165 18.5L165 18.5Q164.4 18.8 163.9 21.6Q163.4 24.4 163.4 29L163.4 29Q163.4 33.1 164.2 35.3Q165.1 37.5 166.3 38.3Q167.6 39.1 168.8 39.1M195.2 54L195.2 54Q193.9 54 191.9 53.8Q190 53.5 188.1 53.1Q186.2 52.8 184.9 52.5L184.9 52.5L183.5 46.8L190.9 40.4Q189 40.1 187.4 38.6Q185.7 37.2 184.7 34.6Q183.8 32.1 183.8 28.7L183.8 28.7Q183.8 26.5 184.2 24.2Q184.6 21.8 185.2 20.4L185.2 20.4Q185.7 19.7 187 18.6Q188.3 17.6 189.9 16.5Q191.5 15.4 192.8 14.6Q194.1 13.9 194.7 13.9L194.7 13.9Q195 13.9 196.1 14.1Q197.2 14.3 198.8 14.5Q200.3 14.8 201.9 15.1Q203.4 15.4 204.5 15.6Q205.6 15.8 205.8 15.9L205.8 15.9L205.8 44.1Q205.8 45.6 204.7 47.3Q203.5 49.1 201.7 50.6Q199.9 52.1 198.2 53Q196.4 54 195.2 54M195 36.4L195 36.4Q195.2 36.4 195.7 36.1Q196.2 35.8 196.8 35.4Q197.4 34.9 197.8 34.6L197.8 34.6L198.3 34.3L198.3 19.7Q197.8 19.6 196.9 19.1Q195.9 18.6 195 18.3Q194 17.9 193.7 18.1L193.7 18.1Q193.2 18.3 192.8 19Q192.5 19.7 192.3 21Q192 22.3 191.9 24.1Q191.8 25.8 191.8 28L191.8 28Q191.8 30.9 192.3 32.7Q192.8 34.6 193.6 35.5Q194.4 36.4 195 36.4M197 50.4L197 50.4Q197.5 50.4 197.8 49.1Q198.1 47.8 198.3 46Q198.5 44.1 198.5 42.4L198.5 42.4L198.5 39.5L198.2 39.3Q197.4 40.1 196.2 41.3Q195.1 42.4 193.9 43.6Q192.8 44.9 191.8 45.9Q190.8 46.9 190.2 47.5L190.2 47.5L190.2 47.9Q190.7 48.1 191.5 48.5Q192.4 48.9 193.5 49.4Q194.6 49.8 195.5 50.1Q196.5 50.4 197 50.4M232.3 28.9L218.3 30.4Q218.4 32.6 219 34.1L219 34.1Q219.7 36 220.8 36.8Q221.9 37.6 222.8 37.6L222.8 37.6Q222.9 37.6 224 37.5Q225 37.5 226.4 37.4Q227.8 37.3 229.2 37.3Q230.5 37.2 231.4 37.2L231.4 37.2L231.4 40.6Q230.5 40.9 229 41.3Q227.5 41.8 225.9 42.3Q224.4 42.7 223.1 43Q221.8 43.4 221.3 43.4L221.3 43.4Q218.1 43.4 215.6 41.9Q213.1 40.4 211.8 37.4Q210.4 34.4 210.4 30.2L210.4 30.2Q210.4 27.2 210.8 24.6Q211.3 21.9 211.8 20.6L211.8 20.6Q212.4 19.8 213.8 18.7Q215.2 17.6 216.8 16.5Q218.5 15.4 219.9 14.7Q221.3 13.9 222 13.9L222 13.9Q225.4 13.9 227.7 15.1Q230 16.4 231.2 19.6Q232.4 22.8 232.3 28.9L232.3 28.9M218.4 26.8L218.4 26.8L224.7 25.7Q224.7 22.3 224.1 20.3Q223.5 18.3 221.9 18.1L221.9 18.1Q221.5 18.1 220.9 18.1Q220.3 18.1 219.9 18.3L219.9 18.3Q219.3 18.7 218.8 21.6L218.8 21.6Q218.4 23.8 218.4 26.8M240 43.4L240 43.4Q239.7 43.4 239.1 42.9Q238.6 42.4 238 41.8Q237.5 41.2 237.5 41L237.5 41L237.5 19.3L235.2 18.4L235.2 15.1L236.2 14.9Q237.2 14.7 238.7 14.5Q240.1 14.3 241.3 14.1Q242.5 13.9 242.8 13.9Q243 13.9 243.5 14.4Q244 14.9 244.5 15.5Q244.9 16 244.9 16.3L244.9 16.3L244.9 18.1Q245.6 17.5 246.6 16.8Q247.5 16 248.4 15.4Q249.3 14.7 249.9 14.3Q250.5 13.9 250.7 13.9L250.7 13.9Q253.5 13.9 255.5 14.8Q257.5 15.7 258.6 17.8Q259.7 19.9 259.7 23.6L259.7 23.6L259.7 38L262 38.9L262 42.2L261 42.3Q259.9 42.5 258.5 42.8Q257.1 43 256 43.2Q254.8 43.4 254.6 43.4Q254.3 43.4 253.7 42.9Q253.1 42.4 252.5 41.8Q252 41.2 252 41L252 41L252 23.7Q252 21.7 251.5 20.9Q251 20.1 250.4 19.9Q249.8 19.7 249.4 19.7L249.4 19.7Q249.2 19.7 248.5 20Q247.8 20.3 247 20.7Q246.1 21.2 245.2 21.5L245.2 21.5L245.2 38L247.5 38.9L247.5 42.2L246.4 42.3Q245.4 42.5 244 42.7Q242.6 43 241.5 43.2Q240.3 43.4 240 43.4',
  },
  SMALL = {
    d: 'M10.9 15.2L10.8 15.7Q8.6 15.4 5.3 15.4Q2 15.4 0.1 15.6L0.1 15.6L0 15Q0.6 14.8 1.3 14.6L1.3 14.6Q1.7 12.2 1.7 8.4Q1.7 4.7 1.3 2.3L1.3 2.3Q0.5 2.2 0 1.9L0 1.9L0.1 1.3Q1.5 1.5 3.5 1.5Q5.5 1.5 7.2 1.3L7.2 1.3L7.2 1.9Q6.7 2.1 5.8 2.2L5.8 2.2Q5.6 3.9 5.6 8Q5.6 12.2 5.7 13.9L5.7 13.9Q6.2 14.1 7.2 14.1Q8.3 14.1 8.9 13.8L8.9 13.8Q9.2 13.1 9.3 11.8L9.3 11.8L10 11.8Q10 14.2 10.9 15.2L10.9 15.2M17.1 18.4L17.1 18.4Q17.7 18.4 18.1 18.3L18.1 18.3Q18.5 16.9 18.5 15.9Q18.6 14.8 18.6 12L18.6 12L18.4 12Q17.1 14.8 15.6 15.7L15.6 15.7Q13.5 15.7 12.8 14.7Q12 13.6 12 11.5L12 11.5Q12 11.4 12 11.2L12 11.2L12.1 8.5Q12.1 8.3 12.1 7.6Q12.1 6.9 12 5.8L12 5.8Q11.4 5.6 10.7 5.5L10.7 5.5L10.7 5.1Q13.4 5.1 16.1 4.6L16.1 4.6L16.3 4.8Q15.8 6.7 15.8 10.5L15.8 10.5Q15.8 12 15.9 12.6Q16 13.3 16.5 13.3Q16.9 13.3 17.4 12.5Q18 11.7 18.4 10.6L18.4 10.6Q18.4 6.6 18.2 5.7L18.2 5.7Q17.5 5.5 17 5.2L17 5.2L17.1 4.8Q18.6 5 20.6 5Q22.5 5 23.7 4.8L23.7 4.8L23.8 5.2Q23.4 5.4 22.3 5.8L22.3 5.8Q22 7.3 22 10.4Q22 13.6 22.4 15.6L22.4 15.6Q21.7 16.8 20 18.2Q18.2 19.6 16.8 20L16.8 20Q14.5 20 11.4 19.1L11.4 19.1L11.4 18.8Q12.3 17.9 12.7 17.4Q13 16.9 13.1 15.9L13.1 15.9L13.7 15.9Q13.8 16.6 13.8 16.9L13.8 16.9Q15.2 18.4 17.1 18.4M35.8 7.5L35.8 7.5Q35.8 8.5 35.3 9.3Q34.7 10.1 33.8 10.5L33.8 10.5L34.3 11.8Q35.1 13.8 35.8 14.6L35.8 14.6Q36.5 14.8 37.1 14.8L37.1 14.8L37.1 15.2Q33.8 15.4 32.4 15.7L32.4 15.7L32.2 15.6Q32.2 14.2 30.8 10.9L30.8 10.9Q30.2 11 30 11L30 11L30 10.5Q31.1 10.4 31.7 9.8Q32.2 9.2 32.2 8.2Q32.2 7.1 31.6 6.9L31.6 6.9Q30.2 7.7 29.4 9.8L29.4 9.8Q29.4 14 29.6 14.7L29.6 14.7Q30.4 14.9 31.1 15.2L31.1 15.2L31.1 15.6Q29.5 15.4 27.4 15.4Q25.3 15.4 24.1 15.6L24.1 15.6L24 15.1Q24.4 14.9 25.4 14.6L25.4 14.6Q25.8 12.9 25.8 8.1Q25.8 3.3 25.5 1.7L25.5 1.7Q24.9 1.4 24.2 1.4L24.2 1.4L24.2 0.9Q28.6 0.9 30.8 0.2L30.8 0.2L31 0.6Q30.5 1 29.8 1.3L29.8 1.3Q29.6 1.6 29.4 3.7Q29.2 5.8 29.2 8.3L29.2 8.3L29.4 8.4Q30.5 5.9 32.2 4.6L32.2 4.6Q35.8 4.6 35.8 7.5M38.6 11.7L38.6 11.7Q38.6 11.5 38.6 11.2L38.6 11.2L38.8 8.5Q38.8 7.3 38.8 6L38.8 6L37.3 6L37.3 6Q37.3 5.5 37.3 5.4L37.3 5.4Q38.9 4.7 39.9 4Q40.9 3.3 42 2L42 2Q42.4 1.9 43 1.9L43 1.9L43.1 2Q42.6 4 42.6 4.9L42.6 4.9L45.6 4.8L45.7 4.9Q45.4 5.7 45.4 6.3L45.4 6.3Q43.8 6.1 42.5 6.1L42.5 6.1L42.4 10.5Q42.4 10.8 42.4 11.1L42.4 11.1Q42.4 13.3 43 13.3L43 13.3Q44.2 13.3 45.2 11.9L45.2 11.9L45.6 12.1Q44.8 13.5 44.1 14.4Q43.4 15.2 42.2 15.7L42.2 15.7Q40.1 15.7 39.4 14.7Q38.6 13.6 38.6 11.7M52.6 13.4L52.6 13.4Q53.5 13.4 54.4 13Q55.3 12.6 55.9 11.9L55.9 11.9L56.2 12.1Q54.7 14.5 51.7 15.7L51.7 15.7Q49.2 15.7 47.8 14.5Q46.3 13.3 46.3 11.2Q46.3 9.1 48 7.3Q49.6 5.5 51.8 4.6L51.8 4.6Q56.1 4.6 56.1 7.3L56.1 7.3Q56.1 8 55.9 8.8L55.9 8.8Q56.5 9.1 57.1 9.1L57.1 9.1L57.1 9.5Q56.9 9.5 56.7 9.5L56.7 9.5Q53.7 9.5 50 10.3L50 10.3Q50 11.8 50.6 12.6Q51.2 13.4 52.6 13.4M51.3 6.2L51.3 6.2Q50.8 6.2 50.4 6.4L50.4 6.4Q50.1 8 50 9.7L50 9.7Q51.2 9.2 52.4 9L52.4 9Q52.4 7.3 52.2 6.8Q52 6.2 51.3 6.2M59.1 8.5L59.1 8.5Q59.1 7.2 58.9 5.8L58.9 5.8Q58.3 5.6 57.5 5.5L57.5 5.5L57.5 5.1Q60.1 5.1 62.7 4.6L62.7 4.6L62.9 4.8Q62.5 6.5 62.5 8.3L62.5 8.3L62.7 8.4Q63.2 7.3 64 6.2Q64.8 5.2 65.8 4.6L65.8 4.6Q67.8 4.6 68.6 5.7Q69.4 6.9 69.4 8.8L69.4 8.8Q69.4 8.9 69.4 9.1L69.4 9.1L69.2 14.6Q70 14.9 70.6 15.2L70.6 15.2L70.5 15.6Q69.2 15.4 67.6 15.4Q66.1 15.4 65.2 15.5L65.2 15.5L65.2 15Q65.6 13.1 65.6 10.7Q65.6 8.4 65.5 7.7Q65.4 7.1 65 7.1L65 7.1Q64.4 7.1 63.7 7.9Q63.1 8.6 62.7 9.8L62.7 9.8Q62.7 13.7 62.9 14.7L62.9 14.7Q63.7 14.9 64.4 15.2L64.4 15.2L64.3 15.6Q62.8 15.4 60.7 15.4Q58.5 15.4 57.3 15.6L57.3 15.6L57.3 15.1Q57.9 14.8 58.7 14.6L58.7 14.6Q59.1 13.1 59.1 8.5M77.9 13.4L77.9 13.4Q78.8 13.4 79.6 13Q80.5 12.6 81.1 11.9L81.1 11.9L81.4 12.1Q80 14.5 76.9 15.7L76.9 15.7Q74.5 15.7 73 14.5Q71.5 13.3 71.5 11.2Q71.5 9.1 73.2 7.3Q74.9 5.5 77.1 4.6L77.1 4.6Q81.3 4.6 81.3 7.3L81.3 7.3Q81.3 8 81.1 8.8L81.1 8.8Q81.8 9.1 82.3 9.1L82.3 9.1L82.3 9.5Q82.1 9.5 82 9.5L82 9.5Q78.9 9.5 75.3 10.3L75.3 10.3Q75.3 11.8 75.8 12.6Q76.4 13.4 77.9 13.4M76.5 6.2L76.5 6.2Q76.1 6.2 75.7 6.4L75.7 6.4Q75.3 8 75.3 9.7L75.3 9.7Q76.5 9.2 77.6 9L77.6 9Q77.6 7.3 77.4 6.8Q77.2 6.2 76.5 6.2M92.7 1.7L92.7 1.7Q92.4 2.2 91.7 2.9Q91 3.5 90.4 3.9L90.4 3.9Q89.9 3.5 89.2 2.9Q88.5 2.2 88.2 1.7L88.2 1.7Q88.5 1.3 89.2 0.8Q89.8 0.3 90.4 0L90.4 0Q91 0.3 91.7 0.8Q92.3 1.3 92.7 1.7M88.6 8.5L88.6 8.5Q88.6 7.2 88.4 5.8L88.4 5.8Q87.9 5.6 87.1 5.5L87.1 5.5L87.1 5.1Q89.9 5.1 92.6 4.6L92.6 4.6L92.7 4.8Q92.2 6.7 92.2 10.2Q92.2 13.7 92.4 14.7L92.4 14.7Q93.3 14.9 94 15.2L94 15.2L93.9 15.6Q92.3 15.4 90.2 15.4Q88.1 15.4 86.9 15.6L86.9 15.6L86.9 15.1Q87.2 14.9 88.3 14.6L88.3 14.6Q88.6 13.1 88.6 8.5',
  };
const MX = 8,
  TOP = 21,
  W = BIG.w + MX * 2,
  H = TOP + BIG.h + 12,
  FX = MX + 57,
  FY = TOP + 11,
  /** Samples per unit when reading the outline of the letters. */
  Q = 2;

type C = readonly [number, number, number];
const mix = (a: C, b: C, t: number): C => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const GOLD: C[] = [
  [255, 248, 214],
  [255, 221, 128],
  [244, 172, 62],
  [205, 112, 34],
  [138, 62, 28],
];
const ramp = (t: number): C => {
  const k = Math.max(0, Math.min(3.999, t * 4)),
    i = Math.floor(k);
  return mix(GOLD[i], GOLD[i + 1], k - i);
};
const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const soft = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Squared distance to the nearest empty pixel along one line (Felzenszwalb and Huttenlocher). */
function sweep(f: Float32Array, at: number, step: number, n: number, v: Int32Array, z: Float32Array, g: Float32Array) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e9;
  z[1] = 1e9;
  for (let q = 0; q < n; q++) g[q] = f[at + q * step];
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      s = (g[q] + q * q - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      if (s > z[k] || k === 0) break;
      k--;
    }
    if (s > z[k]) k++;
    v[k] = q;
    z[k] = k ? s : -1e9;
    z[k + 1] = 1e9;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    f[at + q * step] = (q - v[k]) ** 2 + g[v[k]];
  }
}

export class Logo {
  el = document.createElement('div');
  private c = document.createElement('canvas');
  private x: CanvasRenderingContext2D;
  private base = canvas(1, 1);
  private goo = canvas(1, 1);
  private big = new Path2D();
  private small = new Path2D();
  /** Pixels per unit. */
  private k = 0;
  /** Top of the letters every 1/Q unit along the word, or 0. */
  private crest = new Float32Array(W * Q);
  private foot: [number, number][] = [];
  private drips: { x: number; w: number; l: number; p: number; v: number }[] = [];
  private drops: { x: number; y: number; v: number }[] = [];
  private t = 0;
  private due = 0;
  private dropT = 1.5;

  constructor() {
    this.el.className = 'logo';
    this.el.setAttribute('role', 'heading');
    this.el.setAttribute('aria-level', '1');
    this.el.setAttribute('aria-label', 'Lyktene i Slimskogen');
    this.el.append(this.c);
    this.x = this.c.getContext('2d')!;
    this.big.addPath(new Path2D(BIG.d), new DOMMatrix([1, 0, 0, 1, MX, TOP]));
    this.small.addPath(new Path2D(SMALL.d), new DOMMatrix([1, 0, 0, 1, MX + 72, 2]));
    this.survey();
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  resize() {
    const r = devicePixelRatio || 1,
      tall = innerHeight > innerWidth * 1.1,
      room = Math.min(innerWidth * (tall ? 0.94 : 0.41), innerHeight),
      w = Math.round(room * r),
      k = Math.min(5, w / W);
    this.c.style.width = `${w / r}px`;
    this.c.style.height = `${((w / W) * H) / r}px`;
    if (Math.abs(k - this.k) < 0.01) return;
    this.k = k;
    this.c.width = Math.round(W * k);
    this.c.height = Math.round(H * k);
    this.goo = canvas(W * k, H * k);
    this.carve();
    this.paint();
  }

  /** Find where slime can lie and where it can drip from. */
  private survey() {
    const w = W * Q,
      h = H * Q,
      x = canvas(w, h).getContext('2d', { willReadFrequently: true })!;
    x.scale(Q, Q);
    x.fill(this.big);
    const d = x.getImageData(0, 0, w, h).data,
      on = (i: number, j: number) => j < h && d[(j * w + i) * 4 + 3] > 127;
    for (let i = 0; i < w; i++) {
      for (let j = 0; j < h; j++)
        if (on(i, j)) {
          this.crest[i] = j / Q;
          break;
        }
      for (let j = h - 1; j > (TOP + 34) * Q; j--)
        if (on(i, j)) {
          this.foot.push([i / Q, j / Q]);
          break;
        }
    }
    for (let i = MX; i < W - MX; i++) {
      if (!this.wet(i) || Math.random() > 0.3 || this.drips.some((q) => Math.abs(q.x - i) < 6)) continue;
      this.drips.push({
        x: i,
        w: 1 + Math.random() * 0.9,
        l: 5 + Math.random() * 15,
        p: Math.random() * 9,
        v: 0.25 + Math.random() * 0.4,
      });
    }
  }

  /** Everything that stands still: outline, thickness and the chiselled gold. */
  private carve() {
    const k = this.k,
      c = (this.base = canvas(W * k, H * k)),
      x = c.getContext('2d')!,
      w = c.width,
      h = c.height,
      css = (a: C) => `rgb(${a.map(Math.round).join()})`;
    x.lineJoin = 'round';
    x.scale(k, k);
    for (const [p, deep, edge] of [
      [this.big, 3, 2.4],
      [this.small, 1, 2],
    ] as const) {
      x.strokeStyle = x.fillStyle = '#0e0912';
      x.lineWidth = edge;
      for (let i = 0; i <= deep; i += 0.5) {
        x.save();
        x.translate(0, i);
        x.stroke(p);
        x.restore();
      }
      for (let i = deep; i > 0; i -= 0.25) {
        x.save();
        x.translate(0, i);
        x.fillStyle = css(mix([124, 54, 28], [48, 20, 22], i / deep));
        x.fill(p);
        x.restore();
      }
    }
    const g = x.createLinearGradient(0, 2, 0, 18);
    g.addColorStop(0, '#fff0c4');
    g.addColorStop(1, '#e29642');
    x.fillStyle = g;
    x.fill(this.small);

    // The face: distance to the edge gives a chiselled height, and its slope catches the light
    const m = canvas(w, h),
      y = m.getContext('2d', { willReadFrequently: true })!;
    y.scale(k, k);
    y.fill(this.big);
    const im = y.getImageData(0, 0, w, h),
      d = im.data,
      f = new Float32Array(w * h),
      n = Math.max(w, h),
      v = new Int32Array(n + 1),
      z = new Float32Array(n + 2),
      line = new Float32Array(n);
    for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] > 127 ? 1e6 : 0;
    for (let i = 0; i < w; i++) sweep(f, i, w, h, v, z, line);
    for (let j = 0; j < h; j++) sweep(f, j * w, 1, w, v, z, line);
    const R = 4.6;
    for (let i = 0; i < f.length; i++) {
      const q = Math.min(1, Math.sqrt(f[i]) / k / R);
      f[i] = (q + q * (1 - q) * 0.55) * R;
    }
    const s = Math.max(1, Math.round(k * 0.45));
    for (let j = s; j < h - s; j++)
      for (let i = s; i < w - s; i++) {
        const o = j * w + i;
        if (!d[o * 4 + 3]) continue;
        const X = i / k,
          Y = j / k,
          gx = ((f[o + s] - f[o - s]) * k) / s / 2,
          gy = ((f[o + s * w] - f[o - s * w]) * k) / s / 2,
          lit = gx * 0.5 + gy * 0.8,
          V = (Y - TOP - 5) / 36,
          grain = (vnoise(X * 0.5, Y * 0.22) - 0.5) * 0.14 + (vnoise(X * 2.1, Y * 0.8) - 0.5) * 0.07;
        // A soft bright line where polished metal mirrors the horizon
        const t = 0.24 + V * 0.42 - lit * 0.3 + grain + 0.16 * Math.exp(-(((V - 0.56) / 0.035) ** 2)) * soft(1, 2.5, f[o]),
          q = ramp(t),
          hot = soft(0.75, 1.1, lit) * 0.35;
        d[o * 4] = q[0] + (255 - q[0]) * hot;
        d[o * 4 + 1] = q[1] + (250 - q[1]) * hot;
        d[o * 4 + 2] = q[2] + (225 - q[2]) * hot;
      }
    y.putImageData(im, 0, 0);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(m, 0, 0);
  }
  /** Where the slime has settled, in units of thickness. */
  private wet(x: number) {
    if (!this.crest[Math.round(x * Q)]) return 0;
    const n = vnoise(x * 0.055 + 3.3, 2);
    return n < 0.42 ? 0 : Math.min(1, (n - 0.42) * 9) * (2 + vnoise(x * 0.3, 7) * 3);
  }

  update(dt: number) {
    this.t += dt;
    this.due -= dt;
    this.dropT -= dt;
    for (const d of this.drops) {
      d.v += dt * 95;
      d.y += d.v * dt;
    }
    if (this.due > 0 || !this.el.isConnected) return;
    this.due = 1 / 30;
    if (this.dropT < 0 && this.foot.length) {
      this.dropT = 0.7 + Math.random() * 2.2;
      const f = this.foot[Math.floor(Math.random() * this.foot.length)];
      if (this.wet(f[0])) this.drops.push({ x: f[0], y: f[1] + 1, v: 0 });
    }
    this.drops = this.drops.filter((d) => d.y < H);
    this.paint();
  }

  /** The outline of all slime right now, as one shape. */
  private slime() {
    const t = this.t,
      p = new Path2D(),
      A = this.crest;
    // Pools along the tops, broken wherever a letter ends
    let run: [number, number, number][] = [];
    const close = () => {
      if (run.length > 3) {
        const n = run.length - 1;
        run.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
        for (let i = n; i >= 0; i--) p.lineTo(run[i][0], run[i][1] + run[i][2] * Math.min(1, Math.sqrt(Math.min(i, n - i) / 4)));
        p.closePath();
      }
      run = [];
    };
    for (let i = MX * Q; i < (W - MX) * Q; i++) {
      const x = i / Q,
        w = this.wet(x);
      if (!w || (run.length && Math.abs(A[i] - A[i - 1]) > 2)) close();
      if (w) run.push([x, A[i] - 0.9, w + 0.6 + Math.sin(t * 1.3 + x * 0.21) * 0.7]);
    }
    close();
    for (const d of this.drips) {
      const l = d.l * (0.62 + 0.38 * Math.sin(t * d.v + d.p)) + 2,
        y = A[Math.round(d.x * Q)] - 0.4,
        e = y + l,
        r = d.w * 1.12;
      // Wide where it leaves the pool, thin in the middle, a heavy bead at the end
      p.moveTo(d.x - d.w * 1.7, y);
      p.quadraticCurveTo(d.x - d.w * 0.6, y + 1.5, d.x - d.w * 0.62, y + l * 0.55);
      p.quadraticCurveTo(d.x - d.w * 0.62, e - r * 1.6, d.x - r, e - r * 0.4);
      p.arc(d.x, e - r * 0.4, r, Math.PI, 0, true);
      p.quadraticCurveTo(d.x + d.w * 0.62, e - r * 1.6, d.x + d.w * 0.62, y + l * 0.55);
      p.quadraticCurveTo(d.x + d.w * 0.6, y + 1.5, d.x + d.w * 1.7, y);
      p.closePath();
    }
    for (const d of this.drops) {
      p.moveTo(d.x, d.y - 3.4);
      p.quadraticCurveTo(d.x + 0.4, d.y - 1.6, d.x + 1.1, d.y - 0.4);
      p.arc(d.x, d.y, 1.15, -0.3, Math.PI + 0.3);
      p.quadraticCurveTo(d.x - 0.4, d.y - 1.6, d.x, d.y - 3.4);
      p.closePath();
    }
    return p;
  }

  private paint() {
    const x = this.x,
      k = this.k,
      t = this.t;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, this.c.width, this.c.height);
    x.drawImage(this.base, 0, 0);
    x.setTransform(k, 0, 0, k, 0, 0);
    // A glint runs across the gold now and then
    const g = ((t * 95) % 900) - 60;
    if (g < W + 60) {
      const b = x.createLinearGradient(g - 8, 0, g + 4, 8.4);
      b.addColorStop(0, '#fffce200');
      b.addColorStop(0.6, '#fffce2b0');
      b.addColorStop(1, '#fffce200');
      x.fillStyle = b;
      x.fill(this.big);
    }

    // Slime is shaded on its own layer: dark at the rim, bright where it faces up
    const p = this.slime(),
      s = this.goo.getContext('2d')!;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = 'source-over';
    s.clearRect(0, 0, this.goo.width, this.goo.height);
    s.setTransform(k, 0, 0, k, 0, 0);
    s.lineJoin = 'round';
    s.fillStyle = s.strokeStyle = '#15803a';
    s.lineWidth = 0.5;
    s.fill(p);
    s.stroke(p);
    s.globalCompositeOperation = 'source-atop';
    for (const [dx, dy, c, lw] of [
      [-0.35, -0.5, '#4cc43a', 0],
      [-0.6, -0.95, '#8aea50', -1],
    ] as const) {
      s.save();
      s.translate(dx, dy);
      if (lw < 0) {
        s.strokeStyle = c;
        s.lineWidth = 0.55;
        s.translate(0.8, 1.25);
        s.stroke(p);
      } else {
        s.fillStyle = c;
        s.fill(p);
      }
      s.restore();
    }
    s.fillStyle = '#f0ffd8';
    for (const d of this.drips) {
      const l = d.l * (0.62 + 0.38 * Math.sin(t * d.v + d.p)) + 2;
      s.beginPath();
      s.ellipse(d.x - d.w * 0.35, this.crest[Math.round(d.x * Q)] + l - d.w * 1.5, d.w * 0.24, d.w * 0.42, 0.3, 0, 7);
      s.fill();
    }
    x.lineJoin = 'round';
    x.strokeStyle = '#08221cb0';
    x.lineWidth = 1.7;
    x.stroke(p);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(this.goo, 0, 0);
    x.setTransform(k, 0, 0, k, 0, 0);

    // The flame and its glow
    const fl = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.08,
      R = 17 * fl,
      a = x.createRadialGradient(FX, FY - 3, 0, FX, FY - 3, R);
    a.addColorStop(0, '#ffa23c96');
    a.addColorStop(0.45, '#ff8c2840');
    a.addColorStop(1, '#ff8c2800');
    x.fillStyle = a;
    x.fillRect(FX - R, FY - 3 - R, R * 2, R * 2);
    for (const [r, tall, c] of [
      [4.7, 14.5, '#ff7a22'],
      [3.4, 10.5, '#ffca50'],
      [1.9, 6.4, '#fffad8'],
    ] as const) {
      const T = tall * fl,
        sway = (y: number) => Math.sin(t * 6 + y * 0.45) * (y / 13) * 1.7,
        y0 = FY + 5.4 - r;
      x.fillStyle = c;
      x.beginPath();
      x.moveTo(FX - r, y0);
      x.bezierCurveTo(FX - r + sway(3) * 0.5, y0 - T * 0.35, FX - r * 0.35 + sway(8), y0 - T * 0.5, FX + sway(T) * 1.3, y0 - T);
      x.bezierCurveTo(FX + r * 0.4 + sway(8), y0 - T * 0.6, FX + r + sway(3) * 0.5, y0 - T * 0.35, FX + r, y0);
      x.arc(FX, y0, r, 0, Math.PI);
      x.fill();
    }
  }
}
