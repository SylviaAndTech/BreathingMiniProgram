const cloud = require('wx-server-sdk')

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
})

const db = cloud.database()

// 生成唯一的sessionid
const generateSessionId = () => {
  const timestamp = Date.now().toString(36)
  const randomStr = Math.random().toString(36).substr(2, 9)
  return `session_${timestamp}_${randomStr}`
}

exports.main = async (event, context) => {
  try {
    console.log("收到的参数:", event)

    const { formData } = event
    const { OPENID } = cloud.getWXContext()

    // 生成sessionid
    const sessionid = generateSessionId()
    console.log("生成的sessionid:", sessionid)

    // ✅ 写入数据库（请确保集合名一致）
    const res = await db.collection('user-list').add({
      data: {
        ...formData,
        openid: OPENID,
        sessionid: sessionid, // 添加sessionid字段
        createTime: db.serverDate()
      }
    })

    console.log("写入成功:", res)

    return {
      code: 0,
      msg: 'success',
      id: res._id,
      sessionid: sessionid // 同时返回给前端
    }

  } catch (err) {
    console.error("云函数报错:", err)
    return {
      code: -1,
      msg: err.message
    }
  }
}