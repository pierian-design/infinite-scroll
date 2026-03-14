async function fetchPage(page, pageSize) {
  console.log(`Fetching page ${page}`);
  await new Promise(resolve => setTimeout(resolve, 800));
  const start = (page - 1) * pageSize;
  return Array.from({ length: pageSize }, (_, i) => `Item ${start + i + 1}`);
}

const container = document.getElementById('scroll-container');
const scroll = new InfiniteScroll(container, fetchPage, { itemHeight: 50, pageSize: 20 });