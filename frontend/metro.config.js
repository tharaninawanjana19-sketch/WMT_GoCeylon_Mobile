const { getDefaultConfig } = require('@expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const { pathToFileURL } = require('url');
const { resolve } = require('path');

const config = getDefaultConfig(__dirname);

const cssPath = pathToFileURL(resolve(__dirname, './global.css')).href;

module.exports = withNativeWind(config, { input: cssPath });
