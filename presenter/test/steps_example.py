print('제목',P.js('document.title'),'쪽수',P.js('N'))
for n in (1,9,21,25): go(n); print(n,P.js("document.querySelector('#head').innerText"),'|',P.js("document.querySelector('#script').innerText.length"),'같은 쪽',A.js('st.i+1')==n)
go(6); drag('[data-f="제품"]','#row'); drag('[data-f="매출"]','#col'); same('6'); go(7); click('[data-p="제품 B"]'); same('7')
go(20); drag('[data-f="제품"]','#row'); drag('[data-f="매출"]','#col'); same('20'); go(22); click('.m'); same('22'); go(20); P.shot('p')
