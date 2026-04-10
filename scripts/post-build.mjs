import { cpSync, mkdirSync } from "fs";

mkdirSync("dist/icons", { recursive: true });
cpSync("manifest.json", "dist/manifest.json");
cpSync("public/icons/icon-16.png", "dist/icons/icon-16.png");
cpSync("public/icons/icon-48.png", "dist/icons/icon-48.png");
cpSync("public/icons/icon-128.png", "dist/icons/icon-128.png");
cpSync("src/content/content.css", "dist/assets/content.css");
console.log("Post-build: copied manifest, icons, and content CSS to dist/");
