import desktop from './package.json' with { type: 'json' }

/** 可执行文件名和配置目录使用小写名称，界面、托盘、通知和快捷方式使用首字母大写。 */
export const appName = desktop.productName
export const appTitle = appName.charAt(0).toUpperCase() + appName.slice(1)
