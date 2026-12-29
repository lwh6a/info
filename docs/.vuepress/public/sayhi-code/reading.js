// 只保存课程路由和编号，不记录搜索词、项目名或聊天内容。
function rememberCourse() {
  const match = /^#learn\/(\d{2})(?:\/(\d+))?(?:\/[a-z]+)?$/.exec(location.hash);
  if (!match || Number(match[1]) < 1 || Number(match[1]) > 24) return;
  try {
    localStorage.setItem('sayhi-code.lesson', match[1] + (match[2] ? '/' + match[2] : ''));
  } catch {
    // 隐私模式中无法写入时，课程仍可正常打开。
  }
}
rememberCourse();
window.addEventListener('hashchange', rememberCourse);
window.addEventListener('pagehide', rememberCourse);
