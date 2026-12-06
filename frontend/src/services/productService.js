import api from './api.js';

let seedCatalogRequest;

function normalizeProduct(product) {
  return { ...product, id: product._id || product.id };
}

function seedEmptyCatalog() {
  if (!seedCatalogRequest) {
    seedCatalogRequest = api.post('/products/seed/fakestore')
      .finally(() => { seedCatalogRequest = undefined; });
  }
  return seedCatalogRequest;
}

export async function getProducts(filters = {}) {
  const filtersWithoutEmptyValues = Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value !== '' && value !== undefined),
  );
  const params = { ...filtersWithoutEmptyValues, page: 1, limit: 100 };
  let firstPage = await api.get('/products', { params });
  if (Object.keys(filtersWithoutEmptyValues).length === 0 && firstPage.data.pagination.total === 0) {
    await seedEmptyCatalog();
    firstPage = await api.get('/products', { params });
  }
  const pages = firstPage.data.pagination.pages;
  const products = [...firstPage.data.products];

  for (let page = 2; page <= pages; page += 1) {
    const response = await api.get('/products', { params: { ...params, page } });
    products.push(...response.data.products);
  }

  return { ...firstPage.data, products: products.map(normalizeProduct) };
}

export async function importFakeStoreProducts() {
  const response = await api.post('/products/import/fakestore');
  return response.data;
}

export async function getProduct(productId) {
  const response = await api.get(`/products/${productId}`);
  return normalizeProduct(response.data.product);
}

export async function createProduct(product) {
  const response = await api.post('/products', product);
  return normalizeProduct(response.data.product);
}

export async function updateProduct(productId, product) {
  const response = await api.put(`/products/${productId}`, product);
  return normalizeProduct(response.data.product);
}

export async function deleteProduct(productId) {
  const response = await api.delete(`/products/${productId}`);
  return response.data;
}
