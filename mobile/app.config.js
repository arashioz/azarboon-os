/** @type {import('expo/config').ExpoConfig} */
const baseFromEnv = (process.env.EXPO_PUBLIC_BASE_PATH || "/m").trim();
const baseUrl =
  baseFromEnv === "/" ? "/" : `/${baseFromEnv.replace(/^\/+|\/+$/g, "")}`;

module.exports = {
  ...require("./app.json").expo,
  experiments: {
    typedRoutes: true,
    baseUrl,
  },
};