import ts from "typescript-eslint";
export default ts.config(
  { ignores: ["**/dist/**", "**/generated/**", ".local/**"] },
  ...ts.configs.recommended,
);
