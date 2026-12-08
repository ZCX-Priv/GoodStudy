declare module 'virtual:resources' {
  const categories: import('./types').ResourceCategory[];
  export { categories };
  export default categories;
}
