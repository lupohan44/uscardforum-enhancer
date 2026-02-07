// ==UserScript==
// @name         美卡论坛增强 (USCardForum Enhancer)
// @namespace    https://github.com/lupohan44/uscardforum-enhancer
// @version      1.0
// @description  Add "Block" button next to usernames on uscardforum.com
// @author       lupohan44
// @match        https://www.uscardforum.com/*
// @match        https://*.uscardforum.com/*
// @match        https://uscardforum.com/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=uscardforum.com
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // Configuration
    const BLOCK_EXPIRY_DATE = '3026-02-01 08:00-05:00';
    const COMMENTS_STORAGE_KEY = 'uscardforum_user_comments';

    // ==================== User Comments Functions ====================

    // Get all user comments from localStorage
    function getUserComments() {
        try {
            const data = localStorage.getItem(COMMENTS_STORAGE_KEY);
            return data ? JSON.parse(data) : {};
        } catch (e) {
            console.error('Failed to get user comments:', e);
            return {};
        }
    }

    // Save user comments to localStorage
    function saveUserComments(comments) {
        try {
            localStorage.setItem(COMMENTS_STORAGE_KEY, JSON.stringify(comments));
        } catch (e) {
            console.error('Failed to save user comments:', e);
        }
    }

    // Get comment for a specific user
    function getUserComment(username) {
        const comments = getUserComments();
        return comments[username] || '';
    }

    // Set comment for a specific user
    function setUserComment(username, comment) {
        const comments = getUserComments();
        if (comment.trim()) {
            comments[username] = comment.trim();
        } else {
            delete comments[username];
        }
        saveUserComments(comments);
    }

    // Show comment modal dialog
    function showCommentModal(username, callback) {
        // Remove existing modal if any
        const existingModal = document.getElementById('uscardforum-comment-modal');
        if (existingModal) {
            existingModal.remove();
        }

        const currentComment = getUserComment(username);

        // Create modal overlay
        const overlay = document.createElement('div');
        overlay.id = 'uscardforum-comment-modal';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            z-index: 100000;
            display: flex;
            align-items: center;
            justify-content: center;
        `;

        // Create modal content
        const modal = document.createElement('div');
        modal.style.cssText = `
            background: white;
            border-radius: 8px;
            padding: 20px;
            width: 400px;
            max-width: 90%;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        `;

        modal.innerHTML = `
            <h3 style="margin: 0 0 15px 0; font-size: 16px; color: #333;">备注用户 ${username}</h3>
            <textarea id="comment-input" style="
                width: 100%;
                height: 100px;
                padding: 10px;
                border: 1px solid #ddd;
                border-radius: 4px;
                font-size: 14px;
                resize: vertical;
                box-sizing: border-box;
            " placeholder="输入备注内容...">${currentComment}</textarea>
            <div style="margin-top: 15px; display: flex; justify-content: flex-end; gap: 10px;">
                <button id="comment-cancel" style="
                    padding: 8px 16px;
                    border: 1px solid #ddd;
                    background: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 14px;
                ">取消</button>
                <button id="comment-delete" style="
                    padding: 8px 16px;
                    border: none;
                    background: #d9534f;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 14px;
                    ${currentComment ? '' : 'display: none;'}
                ">删除</button>
                <button id="comment-save" style="
                    padding: 8px 16px;
                    border: none;
                    background: #5cb85c;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 14px;
                ">保存</button>
            </div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        const input = document.getElementById('comment-input');
        const cancelBtn = document.getElementById('comment-cancel');
        const deleteBtn = document.getElementById('comment-delete');
        const saveBtn = document.getElementById('comment-save');

        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);

        // Close modal function
        const closeModal = () => {
            overlay.remove();
        };

        // Click outside to close
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                closeModal();
            }
        });

        // Cancel button
        cancelBtn.addEventListener('click', closeModal);

        // Delete button
        deleteBtn.addEventListener('click', () => {
            setUserComment(username, '');
            closeModal();
            if (callback) callback('');
        });

        // Save button
        saveBtn.addEventListener('click', () => {
            const newComment = input.value;
            setUserComment(username, newComment);
            closeModal();
            if (callback) callback(newComment);
        });

        // Escape key to close
        const handleEscape = (e) => {
            if (e.key === 'Escape') {
                closeModal();
                document.removeEventListener('keydown', handleEscape);
            }
        };
        document.addEventListener('keydown', handleEscape);
    }

    // Create comment display element
    function createCommentDisplay(comment) {
        const span = document.createElement('span');
        span.className = 'uscardforum-user-comment';
        span.style.cssText = `
            margin-left: 6px;
            padding: 2px 6px;
            font-size: 11px;
            background-color: #ffc107;
            color: #333;
            border-radius: 3px;
            font-weight: normal;
        `;
        span.textContent = comment;
        span.title = `备注: ${comment}`;
        return span;
    }

    // Create note button
    function createNoteButton(username, commentDisplayCallback) {
        const button = document.createElement('button');
        const hasComment = !!getUserComment(username);
        button.className = 'uscardforum-note-btn';
        button.textContent = hasComment ? '📝' : '✏️';
        button.title = hasComment ? '编辑备注' : '添加备注';
        button.style.cssText = `
            margin-left: 4px;
            padding: 2px 6px;
            font-size: 11px;
            background-color: #6c757d;
            color: white;
            border: none;
            border-radius: 3px;
            cursor: pointer;
            vertical-align: middle;
            transition: background-color 0.2s;
        `;

        button.addEventListener('mouseenter', () => {
            button.style.backgroundColor = '#5a6268';
        });

        button.addEventListener('mouseleave', () => {
            button.style.backgroundColor = '#6c757d';
        });

        button.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            showCommentModal(username, (newComment) => {
                // Update button icon
                button.textContent = newComment ? '📝' : '✏️';
                button.title = newComment ? '编辑备注' : '添加备注';
                // Update comment display
                if (commentDisplayCallback) {
                    commentDisplayCallback(newComment);
                }
            });
        });

        return button;
    }

    // Get CSRF token from meta tag
    function getCsrfToken() {
        const meta = document.querySelector('meta[name="csrf-token"]');
        return meta ? meta.getAttribute('content') : null;
    }

    // Get current username from the page
    function getCurrentUsername() {
        const currentUser = document.querySelector('#current-user a[data-user-card]');
        if (currentUser) {
            return currentUser.getAttribute('data-user-card');
        }
        // Fallback: try to get from Discourse object
        if (window.Discourse && window.Discourse.User && window.Discourse.User.current()) {
            return window.Discourse.User.current().username;
        }
        return null;
    }

    // Get current user ID
    async function getCurrentUserId() {
        const username = getCurrentUsername();
        if (!username) return null;

        try {
            const response = await fetch(`/u/${username}.json`);
            const data = await response.json();
            return data.user?.id;
        } catch (e) {
            console.error('Failed to get current user ID:', e);
            return null;
        }
    }

    // Get user ID by username
    async function getUserId(username) {
        try {
            const response = await fetch(`/u/${username}.json`);
            const data = await response.json();
            return data.user?.id;
        } catch (e) {
            console.error(`Failed to get user ID for ${username}:`, e);
            return null;
        }
    }

    // Get current muted usernames list
    async function getMutedUsernames() {
        const username = getCurrentUsername();
        if (!username) return [];

        try {
            const response = await fetch(`/u/${username}.json`);
            const data = await response.json();
            return data.user?.muted_usernames || [];
        } catch (e) {
            console.error('Failed to get muted usernames:', e);
            return [];
        }
    }

    // Set notification level to ignore
    async function setNotificationLevel(targetUsername, actingUserId) {
        const csrfToken = getCsrfToken();

        const body = new URLSearchParams({
            notification_level: 'ignore',
            expiring_at: BLOCK_EXPIRY_DATE,
            acting_user_id: actingUserId.toString()
        });

        try {
            const response = await fetch(`/u/${targetUsername}/notification_level.json`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRF-Token': csrfToken
                },
                body: body.toString()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            return await response.json();
        } catch (e) {
            console.error(`Failed to set notification level for ${targetUsername}:`, e);
            throw e;
        }
    }

    // Reset notification level to normal (for unblock)
    async function resetNotificationLevel(targetUsername, actingUserId) {
        const csrfToken = getCsrfToken();

        const body = new URLSearchParams({
            notification_level: 'normal',
            expiring_at: '',
            acting_user_id: actingUserId.toString()
        });

        try {
            const response = await fetch(`/u/${targetUsername}/notification_level.json`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRF-Token': csrfToken
                },
                body: body.toString()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            return await response.json();
        } catch (e) {
            console.error(`Failed to set notification level for ${targetUsername}:`, e);
            throw e;
        }
    }

    // Update muted usernames list
    async function updateMutedUsernames(mutedUsernames) {
        const currentUsername = getCurrentUsername();
        const csrfToken = getCsrfToken();

        const body = new URLSearchParams({
            muted_usernames: mutedUsernames.join(','),
            allow_private_messages: 'true',
            enable_allowed_pm_users: 'false'
        });

        try {
            const response = await fetch(`/u/${currentUsername}.json`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'X-CSRF-Token': csrfToken
                },
                body: body.toString()
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            return await response.json();
        } catch (e) {
            console.error('Failed to update muted usernames:', e);
            throw e;
        }
    }

    // Cache for muted usernames (to avoid repeated API calls)
    let cachedMutedUsernames = null;

    // Get cached muted usernames or fetch if not cached
    async function getCachedMutedUsernames() {
        if (cachedMutedUsernames === null) {
            cachedMutedUsernames = await getMutedUsernames();
        }
        return cachedMutedUsernames;
    }

    // Invalidate cache
    function invalidateMutedCache() {
        cachedMutedUsernames = null;
    }

    // Main block user function
    async function blockUser(username, button) {
        const originalText = button.textContent;
        button.textContent = 'Blocking...';
        button.disabled = true;

        try {
            // Get current user ID
            const actingUserId = await getCurrentUserId();
            if (!actingUserId) {
                throw new Error('Could not get your user ID. Are you logged in?');
            }

            // Step 1: Set notification level to ignore
            await setNotificationLevel(username, actingUserId);

            // Step 2: Add to muted usernames list
            const currentMuted = await getMutedUsernames();
            if (!currentMuted.includes(username)) {
                currentMuted.push(username);
                await updateMutedUsernames(currentMuted);
            }

            // Success
            button.textContent = '✓ Blocked';
            button.style.backgroundColor = '#666';
            button.style.cursor = 'default';

            // Show success notification and refresh
            showNotification(`Successfully blocked ${username}. Refreshing...`, 'success');

            // Refresh the page after a short delay to let user see the notification
            setTimeout(() => {
                window.location.reload();
            }, 1500);

        } catch (e) {
            console.error('Failed to block user:', e);
            button.textContent = 'Failed';
            button.disabled = false;
            showNotification(`Failed to block ${username}: ${e.message}`, 'error');

            // Reset button after 2 seconds
            setTimeout(() => {
                button.textContent = originalText;
            }, 2000);
        }
    }

    // Main unblock user function
    async function unblockUser(username, button) {
        const originalText = button.textContent;
        button.textContent = 'Unblocking...';
        button.disabled = true;

        try {
            // Get current user ID
            const actingUserId = await getCurrentUserId();
            if (!actingUserId) {
                throw new Error('Could not get your user ID. Are you logged in?');
            }

            // Step 1: Reset notification level to normal
            await resetNotificationLevel(username, actingUserId);

            // Step 2: Remove from muted usernames list
            const currentMuted = await getMutedUsernames();
            const updatedMuted = currentMuted.filter(u => u !== username);
            await updateMutedUsernames(updatedMuted);

            // Invalidate cache
            invalidateMutedCache();

            // Success
            button.textContent = '✓ Unblocked';
            button.style.backgroundColor = '#666';
            button.style.cursor = 'default';

            // Show success notification and refresh
            showNotification(`Successfully unblocked ${username}. Refreshing...`, 'success');

            // Refresh the page after a short delay to let user see the notification
            setTimeout(() => {
                window.location.reload();
            }, 1500);

        } catch (e) {
            console.error('Failed to unblock user:', e);
            button.textContent = 'Failed';
            button.disabled = false;
            showNotification(`Failed to unblock ${username}: ${e.message}`, 'error');

            // Reset button after 2 seconds
            setTimeout(() => {
                button.textContent = originalText;
            }, 2000);
        }
    }

    // Show notification
    function showNotification(message, type) {
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 6px;
            color: white;
            font-size: 14px;
            z-index: 99999;
            animation: slideIn 0.3s ease;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        `;
        notification.style.backgroundColor = type === 'success' ? '#28a745' : '#dc3545';
        notification.textContent = message;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transition = 'opacity 0.3s';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Create block button
    function createBlockButton(username, isBlocked = false) {
        const button = document.createElement('button');
        button.className = 'uscardforum-block-btn';

        // Set initial state based on whether user is blocked
        const blockColor = '#d9534f';
        const blockHoverColor = '#c9302c';
        const unblockColor = '#5bc0de';
        const unblockHoverColor = '#31b0d5';

        let currentColor = isBlocked ? unblockColor : blockColor;
        let currentHoverColor = isBlocked ? unblockHoverColor : blockHoverColor;

        button.textContent = isBlocked ? 'Unblock' : 'Block';
        button.style.cssText = `
            margin-left: 6px;
            padding: 2px 8px;
            font-size: 11px;
            background-color: ${currentColor};
            color: white;
            border: none;
            border-radius: 3px;
            cursor: pointer;
            vertical-align: middle;
            transition: background-color 0.2s;
        `;

        button.addEventListener('mouseenter', () => {
            if (!button.disabled) {
                button.style.backgroundColor = currentHoverColor;
            }
        });

        button.addEventListener('mouseleave', () => {
            if (!button.disabled) {
                button.style.backgroundColor = currentColor;
            }
        });

        button.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!button.disabled) {
                if (isBlocked) {
                    unblockUser(username, button);
                } else {
                    blockUser(username, button);
                }
            }
        });

        return button;
    }

    // Create search in Google button
    function createSearchButton(username) {
        const button = document.createElement('button');
        button.textContent = 'Google';
        button.className = 'uscardforum-search-btn';
        button.title = `Search "${username}" on Google`;
        button.style.cssText = `
            margin-left: 4px;
            padding: 2px 8px;
            font-size: 11px;
            background-color: #4285f4;
            color: white;
            border: none;
            border-radius: 3px;
            cursor: pointer;
            vertical-align: middle;
            transition: background-color 0.2s;
        `;

        button.addEventListener('mouseenter', () => {
            button.style.backgroundColor = '#3367d6';
        });

        button.addEventListener('mouseleave', () => {
            button.style.backgroundColor = '#4285f4';
        });

        button.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const query = encodeURIComponent(`"${username}" site:uscardforum.com`);
            window.open(`https://www.google.com/search?q=${query}`, '_blank');
        });

        return button;
    }

    // Check if current page is a topic page
    function isTopicPage() {
        return /\/t\//.test(window.location.pathname);
    }

    // Add block buttons to user links
    async function addBlockButtons() {
        const currentUsername = getCurrentUsername();
        const onTopicPage = isTopicPage();

        // Get the list of muted usernames (cached) - only needed on topic pages
        const mutedUsernames = onTopicPage ? await getCachedMutedUsernames() : [];

        // Select all user card links (usernames in posts, topics, etc.)
        const userLinks = document.querySelectorAll('a[data-user-card]:not([data-block-btn-added])');

        userLinks.forEach(link => {
            const username = link.getAttribute('data-user-card');

            // Skip if it's the current user or already processed
            if (!username || username === currentUsername) {
                link.setAttribute('data-block-btn-added', 'true');
                return;
            }

            // Mark as processed
            link.setAttribute('data-block-btn-added', 'true');

            // Get existing comment (shown everywhere)
            const existingComment = getUserComment(username);

            // Create comment display element (will be updated by callback)
            let commentDisplay = null;
            if (existingComment) {
                commentDisplay = createCommentDisplay(existingComment);
            }

            // Callback to update comment display
            const updateCommentDisplay = (newComment) => {
                // Remove old comment display
                if (commentDisplay && commentDisplay.parentNode) {
                    commentDisplay.remove();
                }
                // Add new comment display if there's a comment
                if (newComment) {
                    commentDisplay = createCommentDisplay(newComment);
                    // Insert after the link
                    if (link.nextSibling) {
                        link.parentNode.insertBefore(commentDisplay, link.nextSibling);
                    } else {
                        link.parentNode.appendChild(commentDisplay);
                    }
                } else {
                    commentDisplay = null;
                }
            };

            // Only show buttons on topic pages
            if (onTopicPage) {
                // Check if user is blocked
                const isBlocked = mutedUsernames.includes(username);

                // Create buttons
                const blockButton = createBlockButton(username, isBlocked);
                const searchButton = createSearchButton(username);
                const noteButton = createNoteButton(username, updateCommentDisplay);

                // Insert after the link: [comment] [Block] [Google] [Note]
                if (link.nextSibling) {
                    // Insert in reverse order due to insertBefore behavior
                    link.parentNode.insertBefore(noteButton, link.nextSibling);
                    link.parentNode.insertBefore(searchButton, noteButton);
                    link.parentNode.insertBefore(blockButton, searchButton);
                    if (commentDisplay) {
                        link.parentNode.insertBefore(commentDisplay, blockButton);
                    }
                } else {
                    if (commentDisplay) {
                        link.parentNode.appendChild(commentDisplay);
                    }
                    link.parentNode.appendChild(blockButton);
                    link.parentNode.appendChild(searchButton);
                    link.parentNode.appendChild(noteButton);
                }
            } else {
                // On non-topic pages, only show comment display (no buttons)
                // But skip compact areas like the posters column (td.posters)
                const isInPostersColumn = link.closest('td.posters, .topic-list-data.posters');
                const isAvatarOnly = link.querySelector('img.avatar') && !link.textContent.trim();

                // Only show comment if not in compact avatar-only areas
                if (commentDisplay && !isInPostersColumn && !isAvatarOnly) {
                    if (link.nextSibling) {
                        link.parentNode.insertBefore(commentDisplay, link.nextSibling);
                    } else {
                        link.parentNode.appendChild(commentDisplay);
                    }
                }
            }
        });
    }

    // Initialize
    function init() {
        // Add CSS animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);

        // Initial scan
        addBlockButtons();

        // Watch for new content (Discourse uses dynamic loading)
        const observer = new MutationObserver((mutations) => {
            let shouldScan = false;
            for (const mutation of mutations) {
                if (mutation.addedNodes.length > 0) {
                    shouldScan = true;
                    break;
                }
            }
            if (shouldScan) {
                addBlockButtons();
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        console.log('USCardForum Block User script loaded');
    }

    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
