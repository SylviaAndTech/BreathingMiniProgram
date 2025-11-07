Page({
  data: {
    sessionId: '' // 初始化sessionId
  } as {
    sessionId: string; // 在类型定义中添加sessionId
  },

  onLoad() {
    // 从存储或全局数据获取sessionId
    const sessionId = wx.getStorageSync('currentSessionId') || (getApp() as any).globalData.currentSessionId;
    this.setData({ sessionId });
    console.log('当前会话ID:', sessionId);
  },
  
  // 表单提交
  submitAssessment(e: any) {
    const formData = e.detail.value;
    const sessionId = this.data.sessionId;
    console.log('评估表单数据:', formData);
    console.log('会话ID:', sessionId);
    
    // 验证是否所有问题都已回答
    if (!this.validateForm(formData)) {
      return;
    }
    
    // 显示加载中
    wx.showLoading({
      title: '提交中...',
    });

    // 调用云函数提交FTND评估数据
    wx.cloud.callFunction({
      name: 'submitFTND',
      data: {
        formData: formData,
        sessionid: sessionId  // 修正：添加了逗号
      },
      success: (res: any) => {
        wx.hideLoading();
        console.log('FTND云函数返回:', res);
        
        if (res.result.code === 0) {
          // 使用云函数返回的分数和等级
          this.showResult(res.result.data.totalScore, res.result.data.dependencyLevel);
        } else {
          wx.showToast({
            title: res.result.message || '提交失败',
            icon: 'none'
          });
        }
      },
      fail: (err: any) => {
        wx.hideLoading();
        console.error('FTND云函数调用失败:', err);
        wx.showToast({
          title: '网络错误，请重试',
          icon: 'none'
        });
      }
    });
  },

  // 表单验证
  validateForm(formData: any): boolean {
    const questions = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'];
    for (let i = 0; i < questions.length; i++) {
      if (!formData[questions[i]]) {
        wx.showToast({
          title: `请回答问题${i + 1}`,
          icon: 'none'
        });
        return false;
      }
    }
    return true;
  },

  // 显示评估结果
  showResult(score: number, level: string) {
    let message = `您的尼古丁依赖评估得分：${score}分\n依赖水平：${level}`;
    
    // 根据分数给出建议
    if (score > 6) {
      message += '\n\n提示：被认为是尼古丁高度依赖，建议寻求专业戒烟帮助。';
    } else if (score > 3) {
      message += '\n\n提示：中度依赖，可以通过意志力和辅助方法戒烟。';
    } else {
      message += '\n\n提示：依赖程度较低，戒烟相对容易。';
    }
    
    wx.showModal({
      title: 'FTND评估结果',
      content: message,
      showCancel: false,
      confirmText: '确定',
      success: (res: any) => {
        if (res.confirm) {
          // 跳转到下一个评估页面（CO浓度评估）
          wx.navigateTo({
            url: '/pages/C2/index'
          });
          console.log('用户确认FTND评估结果');
        }
      }
    });
  }
});