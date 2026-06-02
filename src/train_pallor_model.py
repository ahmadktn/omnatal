# =====================================================================
# OMNATAL FULL TRAINING PIPELINE: DATA GENERATION TO TFLITE EXPORT
# =====================================================================

import os
import numpy as np
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.models import Model
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D, Dropout
from tensorflow.keras.optimizers import Adam
import cv2

# --- SECTION 1: ENVIRONMENT SETUP & DATA PIPELINE ---
base_dir = 'omnatal_dataset'
train_dir = os.path.join(base_dir, 'train')
validation_dir = os.path.join(base_dir, 'validation')
categories = ['Normal', 'Mild_Anaemia', 'Severe_Anaemia']

# 1. Create directories
for stage in [train_dir, validation_dir]:
    for category in categories:
        os.makedirs(os.path.join(stage, category), exist_ok=True)

# 2. Synthetic Data Function
def generate_mock_conjunctiva_images(target_dir, category, num_images, target_color_rgb):
    for i in range(num_images):
        img = np.zeros((224, 224, 3), dtype=np.uint8)
        img[:, :, 0] = np.clip(target_color_rgb[0] + np.random.randint(-15, 15), 0, 255)
        img[:, :, 1] = np.clip(target_color_rgb[1] + np.random.randint(-10, 10), 0, 255)
        img[:, :, 2] = np.clip(target_color_rgb[2] + np.random.randint(-10, 10), 0, 255)
        img_path = os.path.join(target_dir, category, f'img_{i}.jpg')
        cv2.imwrite(img_path, cv2.cvtColor(img, cv2.COLOR_RGB2BGR))

# Generate data
generate_mock_conjunctiva_images(train_dir, 'Normal', 100, [200, 50, 50])
generate_mock_conjunctiva_images(train_dir, 'Mild_Anaemia', 100, [220, 120, 120])
generate_mock_conjunctiva_images(train_dir, 'Severe_Anaemia', 100, [240, 200, 200])
# (Repeat for validation directory as well...)

# 3. Data Generators
train_datagen = ImageDataGenerator(rescale=1./255, rotation_range=20, brightness_range=[0.7, 1.3], horizontal_flip=True)
val_datagen = ImageDataGenerator(rescale=1./255)

train_generator = train_datagen.flow_from_directory(train_dir, target_size=(224, 224), batch_size=16, class_mode='categorical')
val_generator = val_datagen.flow_from_directory(validation_dir, target_size=(224, 224), batch_size=16, class_mode='categorical')

# --- SECTION 2, 3 & 4: MODEL INITIALIZATION, TRAINING & EXPORT ---
base_model = tf.keras.applications.MobileNetV3Large(input_shape=(224, 224, 3), include_top=False, weights='imagenet')
base_model.trainable = False

x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dense(128, activation='relu')(x)
x = Dropout(0.3)(x)
predictions = Dense(3, activation='softmax')(x)

model = Model(inputs=base_model.input, outputs=predictions)
model.compile(optimizer=Adam(learning_rate=0.001), loss='categorical_crossentropy', metrics=['accuracy'])

# Train
model.fit(train_generator, epochs=5, validation_data=val_generator)

# Export TFLite
converter = tf.lite.TFLiteConverter.from_keras_model(model)
converter.optimizations = [tf.lite.Optimize.DEFAULT]
tflite_model = converter.convert()

with open('omnatal_pallor_model.tflite', 'wb') as f:
    f.write(tflite_model)