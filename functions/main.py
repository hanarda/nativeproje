import os
import datetime
from io import BytesIO
import requests
import cv2
import numpy as np
from PIL import Image
import firebase_admin
from firebase_admin import credentials, storage, firestore
from firebase_functions import https_fn, options
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from sklearn.cluster import KMeans

# ----------------- Initialization -----------------

if not firebase_admin._apps:
    print("Initializing Firebase Admin SDK...")
    cred = credentials.Certificate('./morcares-c6a44-firebase-adminsdk-fbsvc-62ff283d99.json')
    firebase_admin.initialize_app(cred, {
        'storageBucket': 'morcares-c6a44.firebasestorage.app'
    })
    print("Firebase Admin initialized.")

# ----------------- Basic Image Processing Functions -----------------

def download_image(url):
    print(f"Downloading image from URL: {url}")
    response = requests.get(url)
    if response.status_code != 200:
        print(f"Failed to download image. Status code: {response.status_code}")
    return Image.open(BytesIO(response.content))

def crop_circle(image_np, circles):
    circles = np.uint16(np.around(circles))
    circle = circles[0][0]
    x, y, r = circle
    x1 = max(0, x - r)
    y1 = max(0, y - r)
    x2 = min(image_np.shape[1], x + r)
    y2 = min(image_np.shape[0], y + r)
    image_crop = image_np[y1:y2, x1:x2]

    mask = np.zeros_like(image_crop, dtype=np.uint8)
    mask_h, mask_w = mask.shape[:2]
    mask_center = (mask_w // 2, mask_h // 2)
    mask_radius = r

    cv2.circle(mask, mask_center, mask_radius, (255, 255, 255), -1)
    image_crop = cv2.bitwise_and(image_crop, mask)
    return image_crop

def find_circles(image_np):
    print("Finding circles in image...")
    image_np = cv2.medianBlur(image_np, 5)
    gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 100, 200)
    circles = cv2.HoughCircles(
        edges,
        cv2.HOUGH_GRADIENT,
        dp=1,
        minDist=500,
        param1=50,
        param2=30,
        minRadius=200,
        maxRadius=2500
    )
    if circles is not None:
        print("Circles detected, cropping image...")
        return crop_circle(image_np, circles)
    print("No circles detected.")
    return None

# ----------------- New Helper Functions for Analysis -----------------

def get_circles(image_np):
    print("Retrieving raw circle data...")
    image_np = cv2.medianBlur(image_np, 5)
    gray = cv2.cvtColor(image_np, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 100, 200)
    circles = cv2.HoughCircles(
        edges,
        cv2.HOUGH_GRADIENT,
        dp=1,
        minDist=500,
        param1=50,
        param2=30,
        minRadius=200,
        maxRadius=2500
    )
    if circles is not None:
        print(f"{len(circles[0])} circles detected.")
    else:
        print("No circles detected in get_circles.")
    return circles

def extract_circle_region(image_np, circle):
    x, y, r = circle
    x1 = max(0, int(x - r))
    y1 = max(0, int(y - r))
    x2 = min(image_np.shape[1], int(x + r))
    y2 = min(image_np.shape[0], int(y + r))
    region = image_np[y1:y2, x1:x2]
    mask = np.zeros_like(region, dtype=np.uint8)
    mask_h, mask_w = mask.shape[:2]
    mask_center = (mask_w // 2, mask_h // 2)
    cv2.circle(mask, mask_center, int(r), (255, 255, 255), -1)
    region = cv2.bitwise_and(region, mask)
    return region

def luminance(color):
    r, g, b = color
    return 0.299 * r + 0.587 * g + 0.114 * b

def plot_palette(colors):
    palette = np.zeros((50, len(colors) * 50, 3), dtype=np.uint8)
    for i, color in enumerate(colors):
        palette[:, i * 50:(i + 1) * 50] = color
    plt.figure(figsize=(8, 2))
    plt.axis("off")
    plt.imshow(palette)
    # Do not call plt.show() in Cloud Functions

def create_color_palette(image, temp_color=False):
    print("Creating color palette...")
    if image.shape[-1] == 4:
        image = image[:, :, :3]
    # Reduce image size further for analysis
    image = cv2.resize(image, (150, 150))  # Reduced from 300x300
    pixels = image.reshape((-1, 3))
    kmeans = KMeans(n_clusters=5, n_init=5, random_state=42)  # Reduced clusters and n_init
    kmeans.fit(pixels)
    colors = np.array(kmeans.cluster_centers_, dtype=np.uint8)
    colors = sorted(colors, key=lambda color: luminance(color), reverse=True)
    colors = np.array(colors)
    rgb_colors = colors.tolist()
    hex_colors = ["#{:02x}{:02x}{:02x}".format(*color) for color in colors]
    temp_to_color = {}
    if temp_color:
        for i, color in enumerate(rgb_colors):
            temp = 32 + i
            temp_to_color[temp] = tuple(color)
        return rgb_colors, hex_colors, temp_to_color
    else:
        return rgb_colors, hex_colors

def closest_color(rgb, temp_to_color):
    colors = np.array(list(temp_to_color.values()), dtype=np.float32)
    rgb = np.array(rgb, dtype=np.float32).reshape(1, -1)
    distances = np.sqrt(np.sum((colors - rgb) ** 2, axis=1))
    closest_rgb = colors[np.argmin(distances)].astype(np.uint8)
    return closest_rgb

def recolor_image(image, temp_to_color):
    if image.shape[-1] == 4:
        image = image[:, :, :3]
    height, width, _ = image.shape
    recolored_image = np.zeros((height, width, 3), dtype=np.float32)
    for y in range(height):
        for x in range(width):
            rgb = tuple(image[y, x])
            recolored_image[y, x, :] = closest_color(rgb, temp_to_color)
    return recolored_image

# ----------------- Firebase HTTPS Callable Function -----------------

@https_fn.on_call(
    memory=options.MemoryOption.GB_1
)
def crop_images(req: https_fn.CallableRequest) -> dict:
    """
    HTTPS callable function to:
      - Download images from provided URLs,
      - Crop them by detecting circles,
      - For each detected circle in the left image, generate a temperature map,
        save the analysis result (plot) to Firebase Storage under "analysis_results",
      - Upload the cropped images,
      - Create a Firestore document in the "CroppedImages" collection with cropped image URLs and analysis result URLs,
      - Return these URLs along with the Firestore document ID.
    """
    try:
        print("crop_images function invoked.")
        data = req.data
        left_image_url = data['leftImageUrl']
        right_image_url = data['rightImageUrl']
        user_id = data['userId']
        product_id = data['productId']
        
        bucket = storage.bucket()
        
        # Download and resize images immediately
        left_image = np.array(download_image(left_image_url))
        right_image = np.array(download_image(right_image_url))
        
        # Resize images to reduce memory usage
        max_dimension = 1024
        for img in [left_image, right_image]:
            h, w = img.shape[:2]
            if h > max_dimension or w > max_dimension:
                scale = max_dimension / max(h, w)
                new_size = (int(w * scale), int(h * scale))
                img = cv2.resize(img, new_size)
        
        # Process images
        left_cropped = find_circles(left_image)
        right_cropped = find_circles(right_image)
        if left_cropped is None or right_cropped is None:
            raise ValueError("Could not detect circles in one or both images")
        
        # Analysis with memory optimization
        circles_left = get_circles(left_image)
        analysis_results = []
        timestamp = datetime.datetime.now().strftime('%Y%m%d_%H%M%S')
        
        if circles_left is not None:
            for i, circle in enumerate(circles_left[0]):
                # Process only first 3 circles maximum
                if i >= 3:
                    break
                    
                region = extract_circle_region(left_image, circle)
                # Resize region for analysis
                region = cv2.resize(region, (300, 300))
                
                rgb_colors, hex_colors, temp_to_color = create_color_palette(region, temp_color=True)
                temperature_map = recolor_image(region, temp_to_color)
                
                # Create figure with smaller size
                fig = plt.figure(figsize=(6, 4), dpi=100)
                plt.imshow(temperature_map.astype(np.uint8))
                patches = [mpatches.Patch(color=np.array(c) / 255, 
                          label=f"{temp}°C")
                          for temp, c in temp_to_color.items()]
                plt.legend(handles=patches, loc="right", title="Temperature (°C)")
                plt.title(f"Circle {i+1}")
                plt.axis("off")
                
                buf = BytesIO()
                plt.savefig(buf, format='JPEG', bbox_inches='tight', dpi=100)
                plt.close(fig)  # Explicitly close figure
                buf.seek(0)
                
                analysis_path = f'analysis_results/{user_id}/{timestamp}_analysis_{i+1}.jpg'
                analysis_blob = bucket.blob(analysis_path)
                analysis_blob.upload_from_string(buf.getvalue(), content_type='image/jpeg')
                analysis_url = analysis_blob.public_url
                analysis_results.append(analysis_url)
                
                # Clear memory
                del buf
                
        # Upload cropped images
        for img, side in [(left_cropped, 'left'), (right_cropped, 'right')]:
            buf = BytesIO()
            Image.fromarray(img).save(buf, format='JPEG', quality=85)
            buf.seek(0)
            
            path = f'cropped_images/{user_id}/{timestamp}_{side}_cropped.jpg'
            blob = bucket.blob(path)
            blob.upload_from_string(buf.getvalue(), content_type='image/jpeg')
            if side == 'left':
                left_url = blob.public_url
            else:
                right_url = blob.public_url
            
            del buf
        
        # Save to Firestore with corrected document reference handling
        db = firestore.client()
        doc_ref = db.collection('CroppedImages').add({
            'userId': user_id,
            'productId': product_id,
            'croppedUrls': {
                'left': left_url,
                'right': right_url
            },
            'analysisResults': analysis_results,
            'createdAt': datetime.datetime.now().isoformat()
        })
        
        # Extract document ID from the tuple
        doc_id = doc_ref[1].id  # The document reference is in the second element of the tuple
        
        return {
            'croppedUrls': {
                'left': left_url,
                'right': right_url
            },
            'analysisResults': analysis_results,
            'docId': doc_id
        }
    
    except Exception as e:
        print(f"Error in crop_images: {str(e)}")
        raise https_fn.HttpsError('internal', str(e))
