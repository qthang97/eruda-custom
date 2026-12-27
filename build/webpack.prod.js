const webpack = require('webpack')
const TerserPlugin = require('terser-webpack-plugin')

exports = require('./webpack.base')

exports.mode = 'production'
exports.entry = { eruda: './src/index', 'eruda.full': './src/full' }
exports.output.filename = '[name].js'
exports.output.clean = true
// The published plugins are complete UMD files with their own module loaders.
exports.module.noParse = /node_modules[\\/]eruda-[^\\/]+[\\/]eruda-[^\\/]+\.js$/
exports.devtool = 'source-map'
exports.plugins = exports.plugins.concat([
  new webpack.DefinePlugin({
    ENV: '"production"',
  }),
])
exports.optimization = {
  minimize: true,
  minimizer: [
    new TerserPlugin({
      extractComments: false,
    }),
  ],
}

module.exports = exports
