// Vite: nhập tệp SQL làm chuỗi (test rollback đọc migration và tệp hoàn tác).
declare module "*.sql?raw" {
  const sql: string;
  export default sql;
}
