const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  const users = db.collection('users');
  const userRes = await users.doc(openid).get().catch(() => null);

  if (!userRes || !userRes.data) {
    await users.doc(openid).set({
      data: {
        nickName: event.nickName || '',
        avatarUrl: event.avatarUrl || '',
        createTime: new Date()
      }
    });
  }

  return {
    openid
  };
};
