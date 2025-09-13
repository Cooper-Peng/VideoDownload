document.addEventListener('DOMContentLoaded', function() {
    // 元素获取
    const passwordModal = document.getElementById('password-modal');
    const passwordInput = document.getElementById('password-input');
    const submitPassword = document.getElementById('submit-password');
    const passwordError = document.getElementById('password-error');
    const mainContent = document.getElementById('main-content');
    const shareLink = document.getElementById('share-link');
    const parseButton = document.getElementById('parse-button');
    const loading = document.getElementById('loading');
    const result = document.getElementById('result');
    const videoTitle = document.getElementById('video-title');
    const videoCover = document.getElementById('video-cover');
    const downloadVideo = document.getElementById('download-video');
    const downloadCover = document.getElementById('download-cover');
    const copyVideoUrl = document.getElementById('copy-video-url');
    const testVideoPlay = document.getElementById('test-video-play');
    const manualVideoUrl = document.getElementById('manual-video-url');
    const testManualUrl = document.getElementById('test-manual-url');

    // 存储解析结果
    let parsedData = null;

    // 密码验证
    submitPassword.addEventListener('click', function() {
        const password = passwordInput.value.trim();
        if (password === '520_Cooper') {
            passwordModal.classList.add('hidden');
            mainContent.classList.remove('hidden');
            // 保存登录状态到本地存储，有效期1小时
            const expireTime = Date.now() + 3600000; // 1小时后过期
            localStorage.setItem('authExpire', expireTime);
        } else {
            passwordError.textContent = '密码错误，请重试';
            passwordInput.value = '';
        }
    });

    // 回车键提交密码
    passwordInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            submitPassword.click();
        }
    });

    // 检查是否已验证
    function checkAuth() {
        const authExpire = localStorage.getItem('authExpire');
        if (authExpire && parseInt(authExpire) > Date.now()) {
            passwordModal.classList.add('hidden');
            mainContent.classList.remove('hidden');
        } else {
            localStorage.removeItem('authExpire');
        }
    }

    // 页面加载时检查验证状态
    checkAuth();

    // 解析链接
    parseButton.addEventListener('click', function() {
        const text = shareLink.value.trim();
        if (!text) {
            alert('请输入分享链接');
            return;
        }

        // 使用正则表达式提取链接
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const matches = text.match(urlRegex);

        if (!matches || matches.length === 0) {
            alert('未找到有效链接，请检查输入');
            return;
        }

        const extractedUrl = matches[0];
        parseVideo(extractedUrl);
    });

    // 调用API解析视频
    function parseVideo(url) {
        // 显示加载动画
        loading.classList.remove('hidden');
        result.classList.add('hidden');

        // 第一步：获取aweme_id
        const getAwemeIdUrl = `http://143.198.24.225/api/douyin/web/get_aweme_id?url=${encodeURIComponent(url)}`;
        console.log('获取aweme_id的URL:', getAwemeIdUrl);

        // 发送请求获取aweme_id
        fetch(getAwemeIdUrl)
            .then(response => {
                if (!response.ok) {
                    throw new Error(`网络响应不正常: ${response.status} ${response.statusText}`);
                }
                return response.json();
            })
            .then(idData => {
                console.log('aweme_id响应:', idData);
                
                if (!idData || idData.code !== 200 || !idData.data) {
                    throw new Error('获取视频ID失败：' + (idData.message || '未知错误'));
                }
                
                // 第二步：使用aweme_id获取视频信息
                const awemeId = idData.data;
                const videoInfoUrl = `http://143.198.24.225/api/douyin/web/fetch_one_video?aweme_id=${awemeId}`;
                console.log('获取视频信息的URL:', videoInfoUrl);
                
                return fetch(videoInfoUrl);
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`网络响应不正常: ${response.status} ${response.statusText}`);
                }
                return response.json();
            })
            .then(data => {
                // 隐藏加载动画
                loading.classList.add('hidden');

                console.log('视频信息响应:', data);
                if (data.code === 200 && data.data && data.data.aweme_detail) {
                    // 保存解析结果
                    parsedData = data.data.aweme_detail;
                    
                    // 显示结果
                    displayResult(parsedData, url);
                } else {
                    alert('解析失败：' + (data.message || '未知错误'));
                }
            })
            .catch(error => {
                loading.classList.add('hidden');
                console.error('API调用错误:', error);
                document.getElementById('result').classList.remove('hidden');
                document.getElementById('video-title').textContent = '解析失败';
                document.getElementById('original-link').textContent = url;
                document.getElementById('video-cover').src = '';
                document.getElementById('video-player').querySelector('source').src = '';
                document.getElementById('video-player').load();
                alert('解析出错：' + error.message);
            });
    }

    // 下载视频
    downloadVideo.addEventListener('click', function() {
        if (!parsedData || !parsedData.url) {
            alert('没有可下载的视频');
            return;
        }
        
        // 检查URL是否有效
        if (!parsedData.url.startsWith('http')) {
            alert('视频链接无效，无法下载');
            return;
        }
        
        console.log('开始下载视频:', parsedData.url);
        
        // 显示下载提示
        const originalText = downloadVideo.textContent;
        downloadVideo.textContent = '正在准备下载...';
        downloadVideo.disabled = true;
        
        // 尝试多种下载方法
        downloadVideoWithMultipleMethods(parsedData.url, `${parsedData.title || '视频'}.mp4`)
            .finally(() => {
                downloadVideo.textContent = originalText;
                downloadVideo.disabled = false;
            });
    });

    // 下载封面
    downloadCover.addEventListener('click', function() {
        if (!parsedData || !parsedData.cover) {
            alert('没有可下载的封面');
            return;
        }
        downloadFile(parsedData.cover, `${parsedData.title || '封面'}.jpg`);
    });

    // 复制视频链接
    copyVideoUrl.addEventListener('click', function() {
        if (!parsedData || !parsedData.url) {
            alert('没有可复制的视频链接');
            return;
        }
        
        // 复制到剪贴板
        navigator.clipboard.writeText(parsedData.url).then(() => {
            alert('视频链接已复制到剪贴板！\n\n请在新标签页中打开链接进行下载。');
        }).catch(err => {
            // 如果clipboard API不可用，使用传统方法
            const textArea = document.createElement('textarea');
            textArea.value = parsedData.url;
            document.body.appendChild(textArea);
            textArea.select();
            try {
                document.execCommand('copy');
                alert('视频链接已复制到剪贴板！\n\n请在新标签页中打开链接进行下载。');
            } catch (err) {
                alert('复制失败，请手动复制以下链接：\n' + parsedData.url);
            }
            document.body.removeChild(textArea);
        });
    });

    // 测试视频播放
    testVideoPlay.addEventListener('click', function() {
        if (!parsedData || !parsedData.url) {
            alert('没有可测试的视频链接');
            return;
        }
        
        console.log('测试视频播放，URL:', parsedData.url);
        
        const videoPlayer = document.getElementById('video-player');
        const videoPlaceholder = document.getElementById('video-placeholder');
        
        // 显示播放器，隐藏占位符
        videoPlayer.style.display = 'block';
        videoPlaceholder.classList.add('hidden');
        
        // 尝试通过代理服务器播放视频
        console.log('尝试通过代理服务器播放视频...');
        
        // 设置视频属性，参考可播放视频
        videoPlayer.setAttribute('controls', '');
        videoPlayer.setAttribute('loop', '');
        videoPlayer.setAttribute('preload', 'metadata');
        videoPlayer.style.width = '100%';
        videoPlayer.style.height = '200px';
        videoPlayer.style.objectFit = 'cover';
        
        // 先尝试代理URL
        const proxyUrl = `http://143.198.24.225/api/douyin/web/proxy_video?url=${encodeURIComponent(parsedData.url)}`;
        console.log('代理URL:', proxyUrl);
        videoPlayer.src = proxyUrl;
        videoPlayer.load();
        
        // 添加播放事件监听
        videoPlayer.oncanplay = function() {
            console.log('视频可以播放');
            alert('视频播放成功！');
        };
        
        let retryCount = 0;
        const maxRetries = 2;
        
        videoPlayer.onerror = function(e) {
            console.log('视频播放失败:', e);
            console.log('错误详情:', videoPlayer.error);
            
            retryCount++;
            console.log(`重试次数: ${retryCount}/${maxRetries}`);
            
            if (retryCount <= maxRetries) {
                // 尝试备用策略
                console.log('尝试备用播放策略...');
                
                if (retryCount === 1) {
                    // 策略1: 尝试直接播放原始URL
                    console.log('尝试直接播放原始URL...');
                    videoPlayer.src = parsedData.url;
                    videoPlayer.load();
                } else if (retryCount === 2) {
                    // 策略2: 尝试设置crossOrigin并播放原始URL
                    console.log('尝试设置crossOrigin并播放原始URL...');
                    videoPlayer.crossOrigin = 'anonymous';
                    videoPlayer.src = parsedData.url;
                    videoPlayer.load();
                }
            } else {
                // 所有策略都失败，显示错误信息
                console.log('所有播放策略都失败，显示错误信息');
                if (videoPlayer.error) {
                    const errorInfo = `错误代码: ${videoPlayer.error.code}\n错误消息: ${videoPlayer.error.message}`;
                    alert(`视频播放失败！\n\n${errorInfo}\n\n这是正常的，因为抖音视频有防盗链保护。\n请使用"复制视频链接"功能在新标签页中播放。`);
                } else {
                    alert('视频播放失败！\n\n这是正常的，因为抖音视频有防盗链保护。\n请使用"复制视频链接"功能在新标签页中播放。');
                }
                
                // 显示占位符
                videoPlayer.style.display = 'none';
                videoPlaceholder.classList.remove('hidden');
            }
        };
        
        // 设置超时，如果5秒内无法播放，显示提示
        setTimeout(() => {
            if (videoPlayer.readyState < 2) {
                console.log('视频加载超时，显示占位符');
                alert('视频无法直接播放！\n\n这是正常的，因为抖音视频有防盗链保护。\n请使用"复制视频链接"功能在新标签页中播放。');
                videoPlayer.style.display = 'none';
                videoPlaceholder.classList.remove('hidden');
            }
        }, 5000);
    });

    // 手动测试视频URL
    testManualUrl.addEventListener('click', function() {
        const url = manualVideoUrl.value.trim();
        if (!url) {
            alert('请输入视频URL');
            return;
        }
        
        if (!url.startsWith('http')) {
            alert('请输入有效的URL（以http开头）');
            return;
        }
        
        console.log('手动测试视频URL:', url);
        
        const videoPlayer = document.getElementById('video-player');
        const videoPlaceholder = document.getElementById('video-placeholder');
        
        // 显示播放器，隐藏占位符
        videoPlayer.style.display = 'block';
        videoPlaceholder.classList.add('hidden');
        
        // 尝试通过代理服务器播放视频
        console.log('尝试通过代理服务器播放手动输入的URL...');
        
        // 设置视频属性，参考可播放视频
        videoPlayer.setAttribute('controls', '');
        videoPlayer.setAttribute('loop', '');
        videoPlayer.setAttribute('preload', 'metadata');
        videoPlayer.style.width = '100%';
        videoPlayer.style.height = '200px';
        videoPlayer.style.objectFit = 'cover';
        
        // 先尝试代理URL
        const proxyUrl = `http://143.198.24.225/api/douyin/web/proxy_video?url=${encodeURIComponent(url)}`;
        console.log('代理URL:', proxyUrl);
        videoPlayer.src = proxyUrl;
        videoPlayer.load();
        
        // 添加播放事件监听
        videoPlayer.oncanplay = function() {
            console.log('手动URL视频可以播放');
            alert('视频播放成功！\n\n这个URL可以正常播放。');
        };
        
        let retryCount = 0;
        const maxRetries = 2;
        
        videoPlayer.onerror = function(e) {
            console.log('手动URL视频播放失败:', e);
            console.log('错误详情:', videoPlayer.error);
            
            retryCount++;
            console.log(`重试次数: ${retryCount}/${maxRetries}`);
            
            if (retryCount <= maxRetries) {
                // 尝试备用策略
                console.log('尝试备用播放策略...');
                
                if (retryCount === 1) {
                    // 策略1: 尝试直接播放原始URL
                    console.log('尝试直接播放原始URL...');
                    videoPlayer.src = url;
                    videoPlayer.load();
                } else if (retryCount === 2) {
                    // 策略2: 尝试设置crossOrigin并播放原始URL
                    console.log('尝试设置crossOrigin并播放原始URL...');
                    videoPlayer.crossOrigin = 'anonymous';
                    videoPlayer.src = url;
                    videoPlayer.load();
                }
            } else {
                // 所有策略都失败，显示错误信息
                console.log('所有播放策略都失败，显示错误信息');
                if (videoPlayer.error) {
                    const errorInfo = `错误代码: ${videoPlayer.error.code}\n错误消息: ${videoPlayer.error.message}`;
                    alert(`视频播放失败！\n\n${errorInfo}\n\n这是正常的，因为抖音视频有防盗链保护。\n请在新标签页中打开此URL播放。`);
                } else {
                    alert('视频播放失败！\n\n这是正常的，因为抖音视频有防盗链保护。\n请在新标签页中打开此URL播放。');
                }
                
                // 显示占位符
                videoPlayer.style.display = 'none';
                videoPlaceholder.classList.remove('hidden');
            }
        };
        
        // 设置超时，如果5秒内无法播放，显示提示
        setTimeout(() => {
            if (videoPlayer.readyState < 2) {
                console.log('手动URL视频加载超时');
                alert('视频无法直接播放！\n\n这是正常的，因为抖音视频有防盗链保护。\n请在新标签页中打开此URL播放。');
                videoPlayer.style.display = 'none';
                videoPlaceholder.classList.remove('hidden');
            }
        }, 5000);
    });

    // 使用多种方法尝试下载视频
    function downloadVideoWithMultipleMethods(videoUrl, filename) {
        return new Promise((resolve, reject) => {
            console.log('开始尝试下载视频，URL:', videoUrl);
            
            // 方法1: 尝试通过后端代理下载
            downloadVideoThroughProxy(videoUrl, filename)
                .then(() => {
                    console.log('代理下载成功');
                    alert('视频下载成功！');
                    resolve();
                })
                .catch(error1 => {
                    console.log('代理下载失败，尝试直接下载:', error1);
                    
                    // 方法2: 尝试直接下载
                    downloadFile(videoUrl, filename)
                        .then(() => {
                            console.log('直接下载成功');
                            alert('视频下载成功！');
                            resolve();
                        })
                        .catch(error2 => {
                            console.log('直接下载失败，尝试iframe方法:', error2);
                            
                            // 方法3: 使用iframe下载
                            downloadWithIframe(videoUrl, filename)
                                .then(() => {
                                    console.log('iframe下载成功');
                                    alert('视频下载成功！');
                                    resolve();
                                })
                                .catch(error3 => {
                                    console.error('所有下载方法都失败了:', error3);
                                    
                                    // 显示详细的错误信息和解决方案
                                    const errorMessage = `
下载失败！原因：抖音视频有防盗链保护。

解决方案：
1. 点击"复制视频链接"按钮
2. 在新标签页中打开链接
3. 右键视频选择"另存为"下载

或者：
1. 安装浏览器扩展（如IDM、Video DownloadHelper等）
2. 使用专业下载工具
                                    `;
                                    
                                    alert(errorMessage);
                                    
                                    // 自动复制链接到剪贴板
                                    navigator.clipboard.writeText(videoUrl).then(() => {
                                        console.log('已自动复制视频链接到剪贴板');
                                    }).catch(() => {
                                        console.log('自动复制失败');
                                    });
                                    
                                    reject(error3);
                                });
                        });
                });
        });
    }

    // 使用iframe下载
    function downloadWithIframe(url, filename) {
        return new Promise((resolve, reject) => {
            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = url;
            iframe.onload = () => {
                setTimeout(() => {
                    document.body.removeChild(iframe);
                    resolve();
                }, 1000);
            };
            iframe.onerror = () => {
                document.body.removeChild(iframe);
                reject(new Error('iframe下载失败'));
            };
            document.body.appendChild(iframe);
        });
    }

    // 通过后端代理下载视频
    function downloadVideoThroughProxy(videoUrl, filename) {
        return new Promise((resolve, reject) => {
            // 使用后端API代理下载
            const proxyUrl = `http://143.198.24.225/api/douyin/web/download_video?url=${encodeURIComponent(videoUrl)}`;
            
            fetch(proxyUrl, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json'
                }
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`代理下载失败: ${response.status} ${response.statusText}`);
                }
                return response.blob();
            })
            .then(blob => {
                // 创建下载链接
                const downloadUrl = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = downloadUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                
                // 清理
                setTimeout(() => {
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(downloadUrl);
                }, 100);
                
                resolve();
            })
            .catch(error => {
                console.error('代理下载失败:', error);
                reject(error);
            });
        });
    }

    // 文件下载函数
    function downloadFile(url, filename) {
        console.log('下载文件:', url, '文件名:', filename);
        
        return new Promise((resolve, reject) => {
            // 使用fetch下载文件，添加适当的请求头
            fetch(url, {
                method: 'GET',
                headers: {
                    'Referer': 'https://www.douyin.com/',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
                }
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                return response.blob();
            })
            .then(blob => {
                // 创建下载链接
                const downloadUrl = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.style.display = 'none';
                a.href = downloadUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                
                // 清理
                setTimeout(() => {
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(downloadUrl);
                }, 100);
                
                resolve();
            })
            .catch(error => {
                console.error('fetch下载失败，尝试直接下载:', error);
                // 如果fetch失败，尝试直接下载
                try {
                    const a = document.createElement('a');
                    a.style.display = 'none';
                    a.href = url;
                    a.download = filename;
                    a.target = '_blank';
                    document.body.appendChild(a);
                    a.click();
                    setTimeout(() => {
                        if (document.body.contains(a)) {
                            document.body.removeChild(a);
                        }
                    }, 100);
                    resolve();
                } catch (directError) {
                    reject(directError);
                }
            });
        });
    }
    
    // 显示解析结果
    function displayResult(data, originalUrl) {
        console.log('显示结果:', data);
        
        // 获取视频标题
        const title = data.desc || '未知标题';
        
        // 获取封面图片URL
        let coverUrl = '';
        if (data.video && data.video.cover && data.video.cover.url_list && data.video.cover.url_list.length > 0) {
            coverUrl = data.video.cover.url_list[0];
        } else if (data.video && data.video.origin_cover && data.video.origin_cover.url_list && data.video.origin_cover.url_list.length > 0) {
            coverUrl = data.video.origin_cover.url_list[0];
        }
        
        // 获取视频下载地址
        let videoUrl = '';
        console.log('视频数据结构:', data.video);
        
        if (data.video && data.video.bit_rate && data.video.bit_rate.length > 0) {
            console.log('可用的视频质量:', data.video.bit_rate.map(rate => ({
                gear_name: rate.gear_name,
                bit_rate: rate.bit_rate,
                height: rate.play_addr ? rate.play_addr.height : 'unknown',
                url: rate.play_addr ? rate.play_addr.url_list[0] : 'no url'
            })));
            
            // 优先选择1080p视频，如果没有则选择最高质量的视频
            let selectedBitRate = data.video.bit_rate.find(rate => rate.gear_name === 'normal_1080_0');
            if (!selectedBitRate) {
                // 如果没有1080p，选择第一个可用的视频
                selectedBitRate = data.video.bit_rate[0];
            }
            
            console.log('选择的视频质量:', selectedBitRate ? selectedBitRate.gear_name : 'none');
            console.log('选择的视频详情:', selectedBitRate);
            
            if (selectedBitRate && selectedBitRate.play_addr && selectedBitRate.play_addr.url_list && selectedBitRate.play_addr.url_list.length > 0) {
                videoUrl = selectedBitRate.play_addr.url_list[0];
                console.log('从bit_rate获取视频URL:', videoUrl);
            }
        }
        
        // 如果bit_rate中没有找到，尝试从play_addr获取
        if (!videoUrl && data.video && data.video.play_addr && data.video.play_addr.url_list && data.video.play_addr.url_list.length > 0) {
            videoUrl = data.video.play_addr.url_list[0];
            console.log('从play_addr获取视频URL:', videoUrl);
        }
        
        // 如果还是没有找到，尝试从download_addr获取
        if (!videoUrl && data.video && data.video.download_addr && data.video.download_addr.url_list && data.video.download_addr.url_list.length > 0) {
            videoUrl = data.video.download_addr.url_list[0];
            console.log('从download_addr获取视频URL:', videoUrl);
        }
        
        if (!videoUrl) {
            console.error('未找到可用的视频URL');
            console.log('所有可用的视频源:', {
                bit_rate: data.video?.bit_rate?.length || 0,
                play_addr: data.video?.play_addr?.url_list?.length || 0,
                download_addr: data.video?.download_addr?.url_list?.length || 0
            });
        } else {
            console.log('最终选择的视频URL:', videoUrl);
            console.log('URL类型检查:', typeof videoUrl);
            console.log('URL长度:', videoUrl.length);
        }
        
        // 设置标题和原链接
        document.getElementById('video-title').textContent = title;
        document.getElementById('original-link').textContent = originalUrl || '';
        
        // 设置封面图片
        document.getElementById('video-cover').src = coverUrl;
        
        // 设置视频播放器
        const videoPlayer = document.getElementById('video-player');
        const videoPlaceholder = document.getElementById('video-placeholder');
        
        // 先隐藏占位符
        videoPlaceholder.classList.add('hidden');
        
        if (videoUrl) {
            console.log('设置视频源:', videoUrl);
            console.log('视频URL是否有效:', videoUrl.startsWith('http'));
            
            // 清除之前的错误状态
            videoPlayer.error = null;
            
            // 设置视频属性，参考您提供的可播放视频
            videoPlayer.setAttribute('controls', '');
            videoPlayer.setAttribute('loop', '');
            videoPlayer.setAttribute('preload', 'metadata');
            videoPlayer.style.width = '100%';
            videoPlayer.style.height = '200px';
            videoPlayer.style.objectFit = 'cover';
            
            // 尝试通过代理服务器播放视频
            console.log('尝试通过代理服务器播放视频...');
            const proxyUrl = `http://143.198.24.225/api/douyin/web/proxy_video?url=${encodeURIComponent(videoUrl)}`;
            console.log('代理URL:', proxyUrl);
            
            // 先尝试代理URL
            videoPlayer.src = proxyUrl;
            videoPlayer.load(); // 重新加载视频
            
            // 添加错误处理
            let retryCount = 0;
            const maxRetries = 2;
            
            videoPlayer.onerror = function(e) {
                console.log('视频播放失败:', e);
                console.log('错误详情:', videoPlayer.error);
                console.log('错误代码:', videoPlayer.error?.code);
                console.log('错误消息:', videoPlayer.error?.message);
                
                retryCount++;
                console.log(`重试次数: ${retryCount}/${maxRetries}`);
                
                if (retryCount <= maxRetries) {
                    // 尝试不同的播放策略
                    console.log('尝试备用播放策略...');
                    
                    if (retryCount === 1) {
                        // 策略1: 尝试直接播放原始URL
                        console.log('尝试直接播放原始URL...');
                        videoPlayer.src = videoUrl;
                        videoPlayer.load();
                    } else if (retryCount === 2) {
                        // 策略2: 尝试设置crossOrigin并播放原始URL
                        console.log('尝试设置crossOrigin并播放原始URL...');
                        videoPlayer.crossOrigin = 'anonymous';
                        videoPlayer.src = videoUrl;
                        videoPlayer.load();
                    }
                } else {
                    // 所有策略都失败，显示占位符
                    console.log('所有播放策略都失败，显示占位符');
                    alert('视频无法直接播放！\n\n这是正常的，因为抖音视频有防盗链保护。\n请使用"复制视频链接"功能在新标签页中播放。');
                    
                    // 隐藏视频播放器，显示占位符
                    videoPlayer.style.display = 'none';
                    videoPlaceholder.classList.remove('hidden');
                }
            };
            
            // 添加加载事件
            videoPlayer.onloadstart = function() {
                console.log('开始加载视频...');
                videoPlayer.style.display = 'block';
                videoPlaceholder.classList.add('hidden');
            };
            
            videoPlayer.onloadedmetadata = function() {
                console.log('视频元数据加载完成');
                console.log('视频时长:', videoPlayer.duration);
                console.log('视频尺寸:', videoPlayer.videoWidth, 'x', videoPlayer.videoHeight);
                videoPlayer.style.display = 'block';
                videoPlaceholder.classList.add('hidden');
            };
            
            videoPlayer.onloadeddata = function() {
                console.log('视频数据加载完成');
                videoPlayer.style.display = 'block';
                videoPlaceholder.classList.add('hidden');
            };
            
            videoPlayer.oncanplay = function() {
                console.log('视频可以播放');
                videoPlayer.style.display = 'block';
                videoPlaceholder.classList.add('hidden');
            };
            
            videoPlayer.oncanplaythrough = function() {
                console.log('视频可以流畅播放');
                videoPlayer.style.display = 'block';
                videoPlaceholder.classList.add('hidden');
            };
            
            // 设置超时，如果8秒内无法播放，显示占位符
            setTimeout(() => {
                if (videoPlayer.readyState < 2) { // HAVE_METADATA
                    console.log('视频加载超时，显示占位符');
                    console.log('当前readyState:', videoPlayer.readyState);
                    videoPlayer.style.display = 'none';
                    videoPlaceholder.classList.remove('hidden');
                }
            }, 8000);
            
        } else {
            // 如果没有视频URL，直接显示占位符
            console.log('没有视频URL，显示占位符');
            videoPlayer.style.display = 'none';
            videoPlaceholder.classList.remove('hidden');
        }
        
        // 保存解析结果供下载使用
        parsedData = {
            title: title,
            cover: coverUrl,
            url: videoUrl
        };
        
        // 更新parsedData供下载按钮使用
        // 不需要重新设置下载按钮事件，因为已经在外部设置了事件监听器
        
        // 显示结果区域
        document.getElementById('result').classList.remove('hidden');
    }
});