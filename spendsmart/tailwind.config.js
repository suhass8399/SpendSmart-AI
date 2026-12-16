export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { ink: { 950:'#040a1f', 900:'#0a1433', 800:'#111f4a', 700:'#1a2c62' }, line:'#2a3c78',
      mint:'#2dd4bf', iris:'#a855f7', sky:'#60a5fa', rose:'#fb7185', amber:'#fbbf24' },
    fontFamily: { display:['Montserrat','system-ui','sans-serif'], sans:['Montserrat','system-ui','sans-serif'] },
    keyframes: {
      pop:{ from:{opacity:0,transform:'scale(.96)'}, to:{opacity:1,transform:'scale(1)'} },
      float:{ '0%,100%':{ transform:'translateY(0)' }, '50%':{ transform:'translateY(-14px)' } },
      drift:{ '0%,100%':{ transform:'translate(0,0)' }, '50%':{ transform:'translate(24px,-18px)' } }
    },
    animation: { pop:'pop .18s ease-out', float:'float 8s ease-in-out infinite', drift:'drift 14s ease-in-out infinite' } } },
  plugins: []
}
