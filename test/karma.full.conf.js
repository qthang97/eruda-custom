module.exports = function (config) {
  config.set({
    basePath: '..',
    frameworks: ['jasmine'],
    plugins: ['karma-jasmine', 'karma-chrome-launcher'],
    files: ['dist/eruda.full.js', 'test/full.js'],
    browsers: ['ChromeHeadless'],
    singleRun: true,
  })
}
