class APSTreeNavigator {
    constructor() {
        this.treeRoot = document.getElementById('treeRoot');
        this.errorContainer = document.getElementById('errorContainer');
        this.viewBtn = document.getElementById('viewBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.downloadTypeSelect = document.getElementById('downloadTypeSelect');
        this.viewerStatus = document.getElementById('viewerStatus');
        
        this.selectedNode = null;
        this.selectedItem = null;
        this.expandedNodes = new Set();
        this.viewerReady = false;
        
        // Track IDs and names for API calls and filename construction
        this.hubId = null;
        this.contentId = null;
        this.revisionId = null;
        this.revisionNumber = null;
        this.contentName = null;
        this.representationName = null;
        
        this.viewBtn.addEventListener('click', () => this.viewModel());
        this.downloadBtn.addEventListener('click', () => this.downloadRepresentation());
        
        this.icons = {
            hub: '🏢',
            collection: '📦',
            content: '📄',
            revision: '🔄',
            representation: '🎨'
        };
    }

    async init() {
        try {
            await this.loadHubs();
            
            // Initialize viewer in background
            viewerManager.initialize().then(() => {
                this.viewerReady = true;
                console.log('Viewer ready');
            }).catch((error) => {
                console.error('Viewer initialization failed:', error);
            });
        } catch (error) {
            console.error('Initialization error:', error);
            this.showError('Failed to load application: ' + error.message);
        }
    }

    async loadHubs() {
        try {
            const response = await fetch('/api/hubs');
            
            if (response.status === 401) {
                window.location.href = '/login.html';
                return;
            }
            
            if (!response.ok) {
                throw new Error('Failed to load hubs');
            }
            
            const data = await response.json();
            const hubs = data.data || data.results || [];
            
            this.treeRoot.innerHTML = '';
            hubs.forEach(hub => {
                this.createTreeNode(hub, 'hub', this.treeRoot, null);
            });
        } catch (error) {
            console.error('Load hubs error:', error);
            this.showError('Error loading hubs: ' + error.message);
        }
    }

    createTreeNode(item, type, parentElement, parentData) {
        const li = document.createElement('li');
        li.className = 'tree-node';
        li.dataset.id = item.id;
        li.dataset.type = type;
        
        // Debug logging - show ALL attribute keys
        if (type === 'content' || type === 'revision' || type === 'representation') {
            console.log(`Creating ${type} node for ID: ${item.id}`);
            console.log('  Full item:', item);
            console.log('  Attributes keys:', item.attributes ? Object.keys(item.attributes) : 'no attributes');
            console.log('  Attributes:', item.attributes);
        }
        
        const content = document.createElement('div');
        content.className = 'tree-node-content';
        
        // Expand button (only for types that have children)
        const hasChildren = type !== 'representation';
        if (hasChildren) {
            const expandBtn = document.createElement('button');
            expandBtn.className = 'tree-expand-btn';
            expandBtn.innerHTML = '▶';
            expandBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleNode(li, item, type, parentData);
            });
            content.appendChild(expandBtn);
        } else {
            const spacer = document.createElement('span');
            spacer.style.width = '20px';
            spacer.style.display = 'inline-block';
            content.appendChild(spacer);
        }
        
        // Icon
        const icon = document.createElement('span');
        icon.className = 'tree-node-icon';
        icon.textContent = this.icons[type] || '📁';
        content.appendChild(icon);
        
        // Label
        const label = document.createElement('span');
        label.className = 'tree-node-label';
        label.textContent = this.getItemName(item, type);
        content.appendChild(label);
        
        // Click handler for selection
        content.addEventListener('click', () => {
            this.selectNode(li, item, type, parentData);
        });
        
        li.appendChild(content);
        
        // Children container (will be populated on expand)
        if (hasChildren) {
            const childrenUl = document.createElement('ul');
            childrenUl.className = 'tree-children';
            li.appendChild(childrenUl);
        }
        
        parentElement.appendChild(li);
        return li;
    }

    getItemName(item, type) {
        // Content Catalog API uses flat structure (data at top level, not in attributes)
        const attributes = item.attributes || item; // Fallback to item itself if no attributes
        let name = '';
        
        if (type === 'revision') {
            // Revisions: format as "Revision X"
            const revisionNumber = item.revisionNumber || attributes.revisionNumber || attributes.version || attributes.number;
            if (revisionNumber !== undefined && revisionNumber !== null) {
                name = `Revision ${revisionNumber}`;
            } else {
                // Fallback to fileName if no revision number
                name = item.fileName || attributes.fileName || attributes.name || 'Revision';
            }
        } else if (type === 'representation') {
            // Representations use productVersion as the display name
            name = item.productVersion || 
                   attributes.productVersion ||
                   item.fileName || 
                   item.name || 
                   attributes.fileName ||
                   attributes.name;
        } else if (type === 'content') {
            // Content uses fileName (at top level, not in attributes!)
            name = item.fileName || 
                   item.name || 
                   item.displayName || 
                   attributes.fileName ||
                   attributes.name || 
                   attributes.displayName;
        } else {
            // Hubs, collections use name or displayName
            name = item.name ||
                   item.displayName || 
                   attributes.name || 
                   attributes.displayName;
        }
        
        // Fallback to ID if no name found
        if (!name) {
            console.warn(`No name found for ${type}:`, item);
            name = item.id;
        }
        
        return name;
    }

    async toggleNode(nodeElement, item, type, parentData) {
        const expandBtn = nodeElement.querySelector('.tree-expand-btn');
        const childrenUl = nodeElement.querySelector('.tree-children');
        const nodeId = item.id;
        
        if (this.expandedNodes.has(nodeId)) {
            // Collapse
            this.expandedNodes.delete(nodeId);
            childrenUl.classList.remove('expanded');
            expandBtn.classList.remove('expanded');
            expandBtn.innerHTML = '▶';
        } else {
            // Expand
            this.expandedNodes.add(nodeId);
            expandBtn.classList.add('expanded');
            expandBtn.innerHTML = '▼';
            
            // Load children if not already loaded
            if (childrenUl.children.length === 0) {
                expandBtn.classList.add('loading');
                await this.loadChildren(item, type, childrenUl, parentData);
                expandBtn.classList.remove('loading');
            }
            
            childrenUl.classList.add('expanded');
        }
    }

    async loadChildren(item, type, childrenContainer, parentData) {
        try {
            let data, childType;
            
            switch (type) {
                case 'hub':
                    // Load collections
                    const collectionsResponse = await fetch(`/api/hubs/${encodeURIComponent(item.id)}/collections`);
                    if (!collectionsResponse.ok) throw new Error('Failed to load collections');
                    data = await collectionsResponse.json();
                    childType = 'collection';
                    this.hubId = item.id;
                    break;
                    
                case 'collection':
                    // Load contents filtered by this collection
                    const contentsResponse = await fetch(`/api/hubs/${encodeURIComponent(this.hubId)}/contents?collectionId=${encodeURIComponent(item.id)}`);
                    if (!contentsResponse.ok) throw new Error('Failed to load contents');
                    data = await contentsResponse.json();
                    childType = 'content';
                    break;
                    
                case 'content':
                    // Load revisions
                    this.contentId = item.id;
                    this.contentName = this.getItemName(item, 'content'); // Capture content name here
                    console.log('Captured content name for filename:', this.contentName);
                    const revisionsResponse = await fetch(`/api/hubs/${encodeURIComponent(this.hubId)}/contents/${encodeURIComponent(item.id)}/revisions`);
                    if (!revisionsResponse.ok) throw new Error('Failed to load revisions');
                    data = await revisionsResponse.json();
                    childType = 'revision';
                    break;
                    
                case 'revision':
                    // Load representations
                    const revisionId = item.id;
                    this.revisionId = revisionId;
                    this.revisionNumber = item.revisionNumber || item.attributes?.revisionNumber || item.attributes?.version || item.attributes?.number;
                    console.log('Captured revision number for filename:', this.revisionNumber);
                    const repsResponse = await fetch(`/api/hubs/${encodeURIComponent(this.hubId)}/contents/${encodeURIComponent(this.contentId)}/revisions/${encodeURIComponent(revisionId)}/representations`);
                    if (!repsResponse.ok) throw new Error('Failed to load representations');
                    data = await repsResponse.json();
                    childType = 'representation';
                    break;
            }
            
            let children = data.data || data.results || [];
            
            // Filter out representations without productVersion
            if (childType === 'representation') {
                children = children.filter(child => {
                    const hasProductVersion = child.productVersion || child.attributes?.productVersion;
                    if (!hasProductVersion) {
                        console.log('Skipping representation without productVersion:', child.id);
                    }
                    return hasProductVersion;
                });
            }
            
            console.log(`Loaded ${children.length} ${childType}s for ${type}`);
            console.log('Raw API response:', data);
            console.log('Children array:', children);
            if (children.length > 0) {
                console.log('First child structure:', children[0]);
            }
            
            if (children.length === 0) {
                const emptyLi = document.createElement('li');
                emptyLi.className = 'tree-loading';
                emptyLi.textContent = 'No items';
                childrenContainer.appendChild(emptyLi);
            } else {
                children.forEach((child, idx) => {
                    console.log(`Child ${idx}:`, child);
                    this.createTreeNode(child, childType, childrenContainer, { 
                        type, 
                        item, 
                        hubId: this.hubId, 
                        contentId: this.contentId,
                        revisionId: this.revisionId,
                        revisionNumber: this.revisionNumber,
                        contentName: this.contentName
                    });
                });
            }
        } catch (error) {
            console.error('Error loading children:', error);
            this.showError(`Failed to load ${type} children: ` + error.message);
        }
    }

    selectNode(nodeElement, item, type, parentData) {
        // Remove previous selection
        if (this.selectedNode) {
            this.selectedNode.querySelector('.tree-node-content').classList.remove('selected');
        }
        
        // Set new selection
        this.selectedNode = nodeElement;
        this.selectedItem = item;
        nodeElement.querySelector('.tree-node-content').classList.add('selected');
        
        // Update context IDs and names from parentData if available
        if (parentData) {
            if (parentData.hubId) this.hubId = parentData.hubId;
            if (parentData.contentId) this.contentId = parentData.contentId;
            if (parentData.revisionId) this.revisionId = parentData.revisionId;
            if (parentData.revisionNumber) this.revisionNumber = parentData.revisionNumber;
            if (parentData.contentName) this.contentName = parentData.contentName;
        }
        
        // Update context IDs and names based on current selection
        if (type === 'hub') {
            this.hubId = item.id;
        } else if (type === 'content') {
            // Content IDs might have a type prefix like "content_" - extract just the ID
            this.contentId = item.id;
            this.contentName = this.getItemName(item, type);
            console.log('Set contentId:', this.contentId, 'contentName:', this.contentName);
        } else if (type === 'revision') {
            this.revisionId = item.id;
            this.revisionNumber = item.revisionNumber || item.attributes?.revisionNumber || item.attributes?.version || item.attributes?.number;
            console.log('Set revisionId:', this.revisionId, 'revisionNumber:', this.revisionNumber);
        } else if (type === 'representation') {
            this.representationName = this.getItemName(item, type);
            console.log('Set representationName:', this.representationName);
        }
        // For representations, rely on parentData to have revisionId
        
        // Enable/disable buttons based on type
        const hasViewableUrn = type === 'representation' && item.relationships?.derivatives?.data?.id;
        const isRvtFile = type === 'representation' && this.contentName && this.contentName.toLowerCase().endsWith('.rvt');
        // Enable View button if: has URN OR is RVT file (which can be translated)
        this.viewBtn.disabled = !(hasViewableUrn || isRvtFile);
        this.downloadBtn.disabled = type !== 'representation';
        
        console.log(`Selected ${type}:`, this.getItemName(item, type));
        console.log('Context IDs:', { hubId: this.hubId, contentId: this.contentId, revisionId: this.revisionId });
        
        // Auto-load preview image for representations
        if (type === 'representation') {
            this.loadPreviewImage();
        }
    }

    async viewModel() {
        if (!this.selectedItem || !this.viewerReady) {
            this.showError('Viewer not ready or no representation selected');
            return;
        }

        try {
            let urn = this.selectedItem.relationships?.derivatives?.data?.id;
            
            // Check if we need to translate the file (no URN and is RVT file)
            if (!urn) {
                const fileName = this.contentName || '';
                const isRvtFile = fileName.toLowerCase().endsWith('.rvt');
                
                if (isRvtFile) {
                    // Trigger translation workflow
                    console.log('RVT file detected, starting translation...');
                    urn = await this.translateAndWait();
                } else {
                    this.showError('This representation does not have a viewable derivative');
                    return;
                }
            }

            this.showLoading('Loading model in viewer...');
            await viewerManager.loadModel(urn);
            this.hideLoading();
            this.showSuccess('Model loaded successfully');
        } catch (error) {
            this.showError('Failed to load model: ' + error.message);
        }
    }

    async translateAndWait() {
        if (!this.hubId || !this.contentId || !this.revisionId || !this.selectedItem) {
            throw new Error('Missing required IDs for translation');
        }

        try {
            // Step 1: Submit translation job
            this.showLoading('Preparing file for translation...');
            
            const response = await fetch('/api/translate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    hubId: this.hubId,
                    contentId: this.contentId,
                    revisionId: this.revisionId,
                    representationId: this.selectedItem.id,
                    fileName: this.contentName
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Translation submission failed');
            }

            const data = await response.json();
            const urn = data.urn;
            
            console.log('Translation submitted, URN:', urn);
            
            // Step 2: Poll for translation status
            this.showLoading('Translating file to SVF2 format...');
            
            let attempts = 0;
            const maxAttempts = 60; // 5 minutes max (5s intervals)
            
            while (attempts < maxAttempts) {
                await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
                
                const statusResponse = await fetch(`/api/translate/status/${encodeURIComponent(urn)}`);
                
                if (!statusResponse.ok) {
                    throw new Error('Failed to check translation status');
                }
                
                const statusData = await statusResponse.json();
                console.log('Translation status:', statusData.status, 'Progress:', statusData.progress);
                
                this.showLoading(`Translating file... ${statusData.progress || '0%'}`);
                
                if (statusData.status === 'success') {
                    console.log('Translation complete!');
                    return urn;
                } else if (statusData.status === 'failed') {
                    throw new Error('Translation failed');
                }
                
                attempts++;
            }
            
            throw new Error('Translation timeout - please try again later');
        } catch (error) {
            console.error('Translation error:', error);
            throw error;
        }
    }

    async loadPreviewImage() {
        if (!this.selectedItem) {
            return;
        }

        if (!this.hubId || !this.contentId || !this.revisionId) {
            console.warn('Missing required IDs for preview image');
            return;
        }

        try {
            this.showLoading('Loading preview image...');
            
            // Get preview image download URL
            const url = `/api/hubs/${encodeURIComponent(this.hubId)}/contents/${encodeURIComponent(this.contentId)}/revisions/${encodeURIComponent(this.revisionId)}/representations/${encodeURIComponent(this.selectedItem.id)}/download?type=PREVIEW_IMAGE`;
            
            const response = await fetch(url, { method: 'POST' });
            
            if (!response.ok) {
                throw new Error('Failed to get preview image URL');
            }
            
            const data = await response.json();
            
            if (data.url || data.signedUrl) {
                const imageUrl = data.url || data.signedUrl;
                
                // Clear viewer and show image
                const viewerContainer = document.getElementById('viewerContainer');
                viewerContainer.innerHTML = `
                    <div class="preview-image-container">
                        <img src="${imageUrl}" alt="Preview" class="preview-image" onload="this.classList.add('loaded')" onerror="this.parentElement.innerHTML='<div class=\\'empty-state\\'><div class=\\'empty-state-icon\\'>⚠️</div><h3>Preview Not Available</h3><p>Could not load preview image</p></div>'">
                        <div class="image-loading">Loading image...</div>
                    </div>
                `;
                
                this.hideLoading();
            } else {
                throw new Error('No preview image URL returned');
            }
        } catch (error) {
            console.warn('Preview image not available:', error.message);
            // Show empty state
            const viewerContainer = document.getElementById('viewerContainer');
            viewerContainer.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📷</div>
                    <h3>No Preview Available</h3>
                    <p>This representation does not have a preview image</p>
                </div>
            `;
            this.hideLoading();
        }
    }

    async downloadRepresentation() {
        if (!this.selectedItem) {
            this.showError('No representation selected');
            return;
        }

        console.log('Download request with IDs:', {
            hubId: this.hubId,
            contentId: this.contentId,
            revisionId: this.revisionId,
            representationId: this.selectedItem.id
        });

        if (!this.hubId || !this.contentId || !this.revisionId) {
            this.showError('Missing required IDs. Please re-select the representation from the tree.');
            return;
        }

        try {
            this.showLoading('Getting download URL...');
            const downloadType = this.downloadTypeSelect.value;
            const url = `/api/hubs/${encodeURIComponent(this.hubId)}/contents/${encodeURIComponent(this.contentId)}/revisions/${encodeURIComponent(this.revisionId)}/representations/${encodeURIComponent(this.selectedItem.id)}/download?type=${downloadType}`;
            console.log('Download URL:', url);
            console.log('Download type:', downloadType);
            
            const response = await fetch(url, { method: 'POST' });
            
            if (!response.ok) {
                throw new Error('Failed to get download URL');
            }
            
            const data = await response.json();
            
            if (data.url || data.signedUrl) {
                const downloadUrl = data.url || data.signedUrl;
                
                // Construct custom filename: {contentName}_{revisionNumber}_{representationName}
                let contentName = this.contentName || 'content';
                const revisionNumber = this.revisionNumber || 'rev';
                const representationName = this.representationName || 'representation';
                
                console.log('Building filename with:', { 
                    contentName: this.contentName, 
                    revisionNumber: this.revisionNumber, 
                    representationName: this.representationName 
                });
                
                // First, try to extract extension from content name (since that's the most reliable)
                let extension = '';
                const contentExtMatch = contentName.match(/\.([^.]+)$/);
                if (contentExtMatch) {
                    extension = contentExtMatch[0]; // includes the dot
                    // Remove extension from content name to avoid duplication
                    contentName = contentName.substring(0, contentName.length - extension.length);
                }
                
                // If no extension from content name, try representation fileName
                if (!extension) {
                    const fileName = this.selectedItem.fileName || this.selectedItem.attributes?.fileName || '';
                    if (fileName) {
                        const extMatch = fileName.match(/\.([^.]+)$/);
                        if (extMatch) {
                            extension = extMatch[0]; // includes the dot
                        }
                    }
                }
                
                // If still no extension, try to extract from download URL
                if (!extension) {
                    try {
                        const urlPath = new URL(downloadUrl).pathname;
                        const urlExtMatch = urlPath.match(/\.([^.]+)$/);
                        if (urlExtMatch) {
                            extension = urlExtMatch[0];
                        }
                    } catch (e) {
                        // If URL parsing fails, leave extension empty
                        console.warn('Could not determine file extension');
                    }
                }
                
                console.log('Extension:', extension);
                
                // Sanitize filename parts (remove invalid characters except dash and underscore)
                const sanitize = (str) => str.replace(/[^a-zA-Z0-9_\-]/g, '_');
                const customFilename = `${sanitize(contentName)}_${sanitize(String(revisionNumber))}_${sanitize(representationName)}${extension}`;
                
                console.log('Downloading as:', customFilename);
                
                // Fetch the actual file and download with custom name
                this.showLoading('Downloading file...');
                const fileResponse = await fetch(downloadUrl);
                
                if (!fileResponse.ok) {
                    throw new Error('Failed to download file');
                }
                
                const blob = await fileResponse.blob();
                const blobUrl = window.URL.createObjectURL(blob);
                
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = customFilename;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                // Clean up the blob URL
                window.URL.revokeObjectURL(blobUrl);
                
                this.hideLoading();
                this.showSuccess('Download started: ' + customFilename);
            } else {
                throw new Error('No download URL returned');
            }
        } catch (error) {
            this.showError('Failed to download: ' + error.message);
        }
    }

    showLoading(message = 'Loading...') {
        const viewerContainer = document.getElementById('viewerContainer');
        let overlay = viewerContainer.querySelector('.loading-overlay');
        
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'loading-overlay';
            viewerContainer.appendChild(overlay);
        }
        
        overlay.innerHTML = `
            <div class="loading-spinner"></div>
            <div class="loading-text">${message}</div>
        `;
    }

    hideLoading() {
        const viewerContainer = document.getElementById('viewerContainer');
        const overlay = viewerContainer.querySelector('.loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    showError(message) {
        this.hideLoading();
        this.errorContainer.innerHTML = `
            <div class="error-message">
                <span class="error-icon">⚠️</span>
                <span>${this.escapeHtml(message)}</span>
            </div>
        `;
        
        setTimeout(() => {
            this.errorContainer.innerHTML = '';
        }, 5000);
    }

    showSuccess(message) {
        this.hideLoading();
        this.viewerStatus.innerHTML = `
            <div class="success-message">
                <span>✅</span>
                <span>${this.escapeHtml(message)}</span>
            </div>
        `;
        
        setTimeout(() => {
            this.viewerStatus.innerHTML = '';
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

const treeNavigator = new APSTreeNavigator();

document.addEventListener('DOMContentLoaded', () => {
    treeNavigator.init();
});

window.treeNavigator = treeNavigator;
