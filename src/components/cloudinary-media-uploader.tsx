"use client";

import { CldUploadWidget } from 'next-cloudinary';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Image as ImageIcon, Video, X, Upload, Loader2 } from 'lucide-react';
import { useState } from 'react';
import Image from 'next/image';

export interface UploadedMedia {
  public_id: string;
  secure_url: string;
  resource_type: 'image' | 'video';
  width: number;
  height: number;
  duration?: number;
  size: number;
  format: string;
  thumbnail_url?: string;
}

interface CloudinaryMediaUploaderProps {
  onImagesChange?: (images: UploadedMedia[]) => void;
  onVideosChange?: (videos: UploadedMedia[]) => void;
  maxVideos?: number;
  initialImages?: UploadedMedia[];
  initialVideos?: UploadedMedia[];
}

export function CloudinaryMediaUploader({
  onImagesChange,
  onVideosChange,
  maxVideos = 3,
  initialImages = [],
  initialVideos = [],
}: CloudinaryMediaUploaderProps) {
  const [images, setImages] = useState<UploadedMedia[]>(initialImages);
  const [videos, setVideos] = useState<UploadedMedia[]>(initialVideos);
  const [isUploading, setIsUploading] = useState(false);

  const handleSuccess = (result: any, resourceType: 'image' | 'video') => {
    const media: UploadedMedia = {
      public_id: result.info.public_id,
      secure_url: result.info.secure_url,
      resource_type: result.info.resource_type,
      width: result.info.width,
      height: result.info.height,
      duration: result.info.duration,
      size: result.info.bytes,
      format: result.info.format,
      thumbnail_url: result.info.thumbnail_url,
    };

    if (resourceType === 'image') {
      const newImages = [...images, media];
      setImages(newImages);
      onImagesChange?.(newImages);
    } else if (resourceType === 'video') {
      if (videos.length >= maxVideos) {
        alert(`Máximo ${maxVideos} videos permitidos`);
        return;
      }
      const newVideos = [...videos, media];
      setVideos(newVideos);
      onVideosChange?.(newVideos);
    }
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
    onImagesChange?.(newImages);
  };

  const removeVideo = (index: number) => {
    const newVideos = videos.filter((_, i) => i !== index);
    setVideos(newVideos);
    onVideosChange?.(newVideos);
  };

  return (
    <div className="space-y-6">
      {/* Upload Buttons */}
      <div className="flex flex-wrap gap-3">
        <CldUploadWidget
          signatureEndpoint="/api/sign-cloudinary-params"
          onSuccess={(result) => handleSuccess(result, 'image')}
          onQueuesStart={() => setIsUploading(true)}
          onQueuesEnd={() => setIsUploading(false)}
          options={{
            multiple: true,
            maxFiles: 10,
            maxFileSize: 10485760, // 10MB for images
            resourceType: 'image',
            folder: 'jerseys/images',
            sources: ['local', 'url', 'camera'],
            clientAllowedFormats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
            styles: {
              palette: {
                window: '#FFFFFF',
                windowBorder: '#E5E7EB',
                tabIcon: '#000000',
                menuIcons: '#6B7280',
                textDark: '#000000',
                textLight: '#FFFFFF',
                link: '#000000',
                action: '#000000',
                inactiveTabIcon: '#9CA3AF',
                error: '#EF4444',
                inProgress: '#000000',
                complete: '#10B981',
                sourceBg: '#F9FAFB'
              }
            }
          }}
        >
          {({ open }) => (
            <Button
              type="button"
              onClick={() => open()}
              disabled={isUploading}
              variant="outline"
              className="gap-2"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
              Subir Fotos
            </Button>
          )}
        </CldUploadWidget>

        <CldUploadWidget
          signatureEndpoint="/api/sign-cloudinary-params"
          onSuccess={(result) => handleSuccess(result, 'video')}
          onQueuesStart={() => setIsUploading(true)}
          onQueuesEnd={() => setIsUploading(false)}
          options={{
            multiple: true,
            maxFiles: maxVideos,
            maxFileSize: 104857600, // 100MB for videos
            resourceType: 'video',
            folder: 'jerseys/videos',
            sources: ['local', 'url', 'camera'],
            clientAllowedFormats: ['mp4', 'mov', 'avi', 'webm'],
            styles: {
              palette: {
                window: '#FFFFFF',
                windowBorder: '#E5E7EB',
                tabIcon: '#000000',
                menuIcons: '#6B7280',
                textDark: '#000000',
                textLight: '#FFFFFF',
                link: '#000000',
                action: '#000000',
                inactiveTabIcon: '#9CA3AF',
                error: '#EF4444',
                inProgress: '#000000',
                complete: '#10B981',
                sourceBg: '#F9FAFB'
              }
            }
          }}
        >
          {({ open }) => (
            <Button
              type="button"
              onClick={() => open()}
              disabled={isUploading || videos.length >= maxVideos}
              variant="outline"
              className="gap-2"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Video className="h-4 w-4" />
              )}
              Subir Videos ({videos.length}/{maxVideos})
            </Button>
          )}
        </CldUploadWidget>
      </div>

      {/* Images Preview */}
      {images.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Fotos ({images.length})</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {images.map((img, index) => (
              <Card key={img.public_id} className="overflow-hidden relative group">
                <CardContent className="p-0">
                  <div className="relative aspect-square">
                    <Image
                      src={img.secure_url}
                      alt={`Imagen ${index + 1}`}
                      fill
                      className="object-cover"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeImage(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="p-2 bg-muted/50">
                    <p className="text-xs text-muted-foreground truncate">
                      {(img.size / 1024 / 1024).toFixed(2)}MB • {img.format.toUpperCase()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Videos Preview */}
      {videos.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Videos ({videos.length}/{maxVideos})</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {videos.map((vid, index) => (
              <Card key={vid.public_id} className="overflow-hidden relative group">
                <CardContent className="p-0">
                  <div className="relative aspect-video bg-black">
                    <video
                      src={vid.secure_url}
                      controls
                      className="w-full h-full"
                      preload="metadata"
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="destructive"
                      className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                      onClick={() => removeVideo(index)}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                  <div className="p-2 bg-muted/50 flex items-center justify-between">
                    <p className="text-xs text-muted-foreground truncate">
                      {(vid.size / 1024 / 1024).toFixed(2)}MB • {vid.format.toUpperCase()}
                    </p>
                    {vid.duration && (
                      <Badge variant="secondary" className="text-xs">
                        {Math.round(vid.duration)}s
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {images.length === 0 && videos.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <Upload className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground mb-2">
              No hay archivos subidos
            </p>
            <p className="text-xs text-muted-foreground">
              Sube fotos y videos de la camiseta
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
