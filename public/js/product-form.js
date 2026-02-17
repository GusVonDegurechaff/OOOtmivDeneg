document.addEventListener('DOMContentLoaded', async () => {
  const form = document.getElementById('productForm');
  const title = document.getElementById('formTitle');
  const articulInput = document.getElementById('articul');
  const preview = document.getElementById('preview');
  const photoInput = document.getElementById('photo');
  const submitBtn = document.getElementById('submitBtn');

  // Читаем артикул из URL
  const urlParams = new URLSearchParams(window.location.search);
  const articulFromUrl = urlParams.get('articul');

  let isEdit = false;

  if (articulFromUrl) {
    isEdit = true;
    title.textContent = 'Редактирование товара';
    submitBtn.textContent = 'Сохранить изменения';

    // Сразу ставим артикул в поле
    articulInput.value = articulFromUrl.trim();
    articulInput.readOnly = true;

    console.log('Артикул из URL:', articulFromUrl);
    console.log('Артикул в поле:', articulInput.value);

    try {
      const res = await fetch(`/api/products/${encodeURIComponent(articulFromUrl)}`);
      if (!res.ok) throw new Error('Товар не найден');

      const product = await res.json();
      console.log('Данные товара:', product);

      // Заполняем поля
      document.getElementById('name').value = product.productname || '';
      document.getElementById('description').value = product.productdescription || '';
      document.getElementById('category').value = product.productcategory || 'Творчество';
      document.getElementById('manufacturer').value = product.productmanufacturer || '';
      document.getElementById('cost').value = product.productcost || 0;
      document.getElementById('discount').value = product.productdiscountamount || 0;
      document.getElementById('quantity').value = product.productquantityinstock || 0;
      document.getElementById('status').value = product.productstatus || 'В наличии';

      // Фото
      preview.src = `/images/${articulFromUrl}.jpg`;
      preview.style.display = 'block';
      preview.onerror = () => preview.src = 'images/picture.png';
    } catch (err) {
      alert('Ошибка загрузки товара: ' + err.message);
      console.error(err);
    }
  } else {
    // режим добавления
    title.textContent = 'Добавление товара';
    submitBtn.textContent = 'Добавить товар';

    articulInput.readOnly = true;
    articulInput.value = '';          // пока пусто

    // Простейшая генерация (лучше заменить на нормальную логику)
    const randomArticul = 'ART-' + Date.now().toString().slice(-6) + '-' + Math.floor(Math.random()*1000);
    articulInput.value = randomArticul;

    // Можно ещё красиво показать пользователю
    // document.getElementById('articulDisplay').textContent = randomArticul;
}

  // Предпросмотр нового фото
  photoInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      preview.src = URL.createObjectURL(file);
      preview.style.display = 'block';
    }
  });

  // Отмена
  document.getElementById('cancelBtn').onclick = () => {
    window.location.href = '/products.html';
  };

  // Сохранение формы
  form.onsubmit = async (e) => {
    e.preventDefault();

    const articul = articulInput.value.trim();
    if (!articul) {
      alert('Артикул обязателен!');
      return;
    }

    const formData = new FormData();
    formData.append('articul', articul);
    formData.append('name', document.getElementById('name').value.trim());
    formData.append('description', document.getElementById('description').value.trim());
    formData.append('category', document.getElementById('category').value);
    formData.append('manufacturer', document.getElementById('manufacturer').value.trim());
    formData.append('cost', document.getElementById('cost').value);
    formData.append('discount', document.getElementById('discount').value);
    formData.append('quantity', document.getElementById('quantity').value);
    formData.append('status', document.getElementById('status').value.trim());

    if (photoInput.files[0]) {
      formData.append('photo', photoInput.files[0]);
    }

    try {
      const method = isEdit ? 'PUT' : 'POST';
      const url = isEdit ? `/api/products/${encodeURIComponent(articul)}` : '/api/products';

      const res = await fetch(url, { method, body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Ошибка сохранения');

      alert(isEdit ? 'Товар обновлён!' : 'Товар добавлен!');
      window.location.href = '/products.html';
    } catch (err) {
      alert('Ошибка: ' + err.message);
      console.error(err);
    }
  };
});