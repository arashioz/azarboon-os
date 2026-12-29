const [major, minor] = process.versions.node.split(".").map(Number);
const ok =
  major > 22 || (major === 22 && minor >= 13) || major >= 24;
if (!ok) {
  console.error(
    `\n❌ Expo SDK 58 needs Node >= 22.13 (فعلی: ${process.versions.node}).\n` +
      "   در پوشه mobile: nvm use 22   سپس npm start\n",
  );
  process.exit(1);
}